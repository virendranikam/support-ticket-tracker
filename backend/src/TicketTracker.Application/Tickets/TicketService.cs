using Microsoft.Extensions.Logging;
using TicketTracker.Application.Common;
using TicketTracker.Domain.Tickets;

namespace TicketTracker.Application.Tickets;

/// <summary>
/// The ticket use cases. Methods that target a single ticket return <c>null</c> or <c>false</c>
/// when it does not exist (or was deleted while the request ran), and the caller decides how to
/// report that.
/// </summary>
public sealed class TicketService(
    ITicketRepository ticketRepository,
    TimeProvider timeProvider,
    ILogger<TicketService> logger)
{
    public async Task<TicketResponse> CreateAsync(CreateTicketRequest request, CancellationToken cancellationToken)
    {
        var ticket = new Ticket(
            request.Title,
            request.Description,
            request.Status ?? TicketStatus.Open,
            request.Priority ?? TicketPriority.Medium,
            timeProvider.GetUtcNow());

        await ticketRepository.AddAsync(ticket, cancellationToken);

        // Only the id is logged: titles and descriptions can contain customer data.
        logger.LogInformation("Ticket {TicketId} created", ticket.Id);
        return TicketResponse.From(ticket);
    }

    public async Task<PagedResponse<TicketResponse>> ListAsync(TicketListQuery query, CancellationToken cancellationToken)
    {
        var page = await ticketRepository.GetPageAsync(query, cancellationToken);
        var items = page.Items.Select(TicketResponse.From).ToList();

        return new PagedResponse<TicketResponse>(items, query.Page, query.PageSize, page.TotalCount);
    }

    public async Task<TicketResponse?> GetAsync(int id, CancellationToken cancellationToken)
    {
        var ticket = await ticketRepository.FindByIdAsync(id, cancellationToken);
        return ticket is null ? null : TicketResponse.From(ticket);
    }

    // In the two methods below, request validation has already guaranteed that status and
    // priority are present (see UpdateTicketRequest and ChangeTicketStatusRequest).

    public Task<TicketResponse?> UpdateAsync(int id, UpdateTicketRequest request, CancellationToken cancellationToken) =>
        ModifyAsync(
            id,
            ticket => ticket.Update(
                request.Title,
                request.Description,
                request.Status!.Value,
                request.Priority!.Value,
                timeProvider.GetUtcNow()),
            cancellationToken);

    /// <summary>
    /// Changes the status and nothing else, so it cannot overwrite a title, description or
    /// priority that someone else edited in the meantime.
    /// </summary>
    public Task<TicketResponse?> ChangeStatusAsync(int id, ChangeTicketStatusRequest request, CancellationToken cancellationToken) =>
        ModifyAsync(
            id,
            ticket => ticket.ChangeStatus(request.Status!.Value, timeProvider.GetUtcNow()),
            cancellationToken);

    public async Task<bool> DeleteAsync(int id, CancellationToken cancellationToken)
    {
        var deleted = await ticketRepository.DeleteAsync(id, cancellationToken);
        if (deleted)
        {
            logger.LogInformation("Ticket {TicketId} deleted", id);
        }

        return deleted;
    }

    public async Task<TicketSummaryResponse> GetSummaryAsync(CancellationToken cancellationToken)
    {
        // The database returns at most one row per status and priority combination (nine rows),
        // so folding them here is cheap and lists every status and priority, including empty ones.
        var groupCounts = await ticketRepository.CountByStatusAndPriorityAsync(cancellationToken);

        var byStatus = Enum.GetValues<TicketStatus>()
            .Select(status => new StatusCount(
                status,
                groupCounts.Where(group => group.Status == status).Sum(group => group.Count)))
            .ToList();

        var byPriority = Enum.GetValues<TicketPriority>()
            .Select(priority => new PriorityCount(
                priority,
                groupCounts.Where(group => group.Priority == priority).Sum(group => group.Count)))
            .ToList();

        return new TicketSummaryResponse(groupCounts.Sum(group => group.Count), byStatus, byPriority);
    }

    private async Task<TicketResponse?> ModifyAsync(int id, Action<Ticket> modify, CancellationToken cancellationToken)
    {
        var ticket = await ticketRepository.FindByIdAsync(id, cancellationToken);
        if (ticket is null)
        {
            return null;
        }

        modify(ticket);

        var saved = await ticketRepository.UpdateAsync(ticket, cancellationToken);
        if (!saved)
        {
            return null;
        }

        logger.LogInformation("Ticket {TicketId} updated", ticket.Id);
        return TicketResponse.From(ticket);
    }
}
