using Microsoft.Extensions.Logging;
using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Application.Tickets;

public sealed class TicketManagementService(
    ITicketRepository ticketRepository,
    TimeProvider timeProvider,
    ILogger<TicketManagementService> logger)
{
    private const TicketStatus DefaultStatus = TicketStatus.Open;
    private const TicketPriority DefaultPriority = TicketPriority.Medium;

    public async Task<TicketResponse> CreateTicketAsync(CreateTicketRequest request, CancellationToken cancellationToken)
    {
        var ticket = new Ticket(
            request.Title,
            request.Description,
            request.Status ?? DefaultStatus,
            request.Priority ?? DefaultPriority,
            timeProvider.GetUtcNow());

        await ticketRepository.CreateAsync(ticket, cancellationToken);

        // Titles and descriptions can contain customer data, so only the id is logged.
        logger.LogInformation("Ticket {TicketId} created", ticket.Id);
        return TicketResponse.FromTicket(ticket);
    }

    public async Task<TicketListResponse> ListTicketsAsync(TicketListCriteria criteria, CancellationToken cancellationToken)
    {
        var result = await ticketRepository.ListAsync(criteria, cancellationToken);
        var items = result.Tickets.Select(TicketResponse.FromTicket).ToList();

        return new TicketListResponse(items, criteria.Page, criteria.PageSize, result.TotalCount);
    }

    public async Task<TicketResponse?> GetTicketAsync(int ticketId, CancellationToken cancellationToken)
    {
        var ticket = await ticketRepository.FindByIdAsync(ticketId, cancellationToken);
        return ticket is null ? null : TicketResponse.FromTicket(ticket);
    }

    public async Task<TicketResponse?> UpdateTicketAsync(
        int ticketId,
        UpdateTicketRequest request,
        CancellationToken cancellationToken)
    {
        var ticket = await ApplyChangeAsync(
            ticketId,
            ticket => ticket.Update(
                request.Title,
                request.Description,
                request.Status!.Value,
                request.Priority!.Value,
                timeProvider.GetUtcNow()),
            cancellationToken);

        if (ticket is null)
        {
            return null;
        }

        logger.LogInformation("Ticket {TicketId} updated", ticketId);
        return TicketResponse.FromTicket(ticket);
    }

    public async Task<TicketResponse?> ChangeTicketStatusAsync(
        int ticketId,
        ChangeTicketStatusRequest request,
        CancellationToken cancellationToken)
    {
        var ticket = await ApplyChangeAsync(
            ticketId,
            ticket => ticket.ChangeStatus(request.Status!.Value, timeProvider.GetUtcNow()),
            cancellationToken);

        if (ticket is null)
        {
            return null;
        }

        logger.LogInformation("Ticket {TicketId} status changed to {TicketStatus}", ticketId, ticket.Status);
        return TicketResponse.FromTicket(ticket);
    }

    public async Task<bool> DeleteTicketAsync(int ticketId, CancellationToken cancellationToken)
    {
        var deleted = await ticketRepository.TryDeleteAsync(ticketId, cancellationToken);
        if (deleted)
        {
            logger.LogInformation("Ticket {TicketId} deleted", ticketId);
        }

        return deleted;
    }

    public async Task<TicketSummaryResponse> GetTicketSummaryAsync(CancellationToken cancellationToken)
    {
        // At most nine rows, one per status and priority combination.
        var ticketCounts = await ticketRepository.CountByStatusAndPriorityAsync(cancellationToken);

        var byStatus = Enum.GetValues<TicketStatus>()
            .Select(status => new TicketStatusCount(
                status,
                ticketCounts.Where(ticketCount => ticketCount.Status == status).Sum(ticketCount => ticketCount.Count)))
            .ToList();

        var byPriority = Enum.GetValues<TicketPriority>()
            .Select(priority => new TicketPriorityCount(
                priority,
                ticketCounts.Where(ticketCount => ticketCount.Priority == priority).Sum(ticketCount => ticketCount.Count)))
            .ToList();

        return new TicketSummaryResponse(ticketCounts.Sum(ticketCount => ticketCount.Count), byStatus, byPriority);
    }

    private async Task<Ticket?> ApplyChangeAsync(
        int ticketId,
        Action<Ticket> applyChange,
        CancellationToken cancellationToken)
    {
        var ticket = await ticketRepository.FindByIdAsync(ticketId, cancellationToken);
        if (ticket is null)
        {
            return null;
        }

        applyChange(ticket);

        var saved = await ticketRepository.TrySaveChangesAsync(cancellationToken);
        return saved ? ticket : null;
    }
}
