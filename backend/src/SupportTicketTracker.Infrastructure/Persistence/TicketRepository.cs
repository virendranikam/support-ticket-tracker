using Microsoft.EntityFrameworkCore;
using SupportTicketTracker.Application.Tickets;
using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Infrastructure.Persistence;

internal sealed class TicketRepository(SupportTicketTrackerDbContext dbContext) : ITicketRepository
{
    public async Task CreateAsync(Ticket ticket, CancellationToken cancellationToken)
    {
        dbContext.Tickets.Add(ticket);
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    public Task<Ticket?> FindByIdAsync(int ticketId, CancellationToken cancellationToken) =>
        dbContext.Tickets.FirstOrDefaultAsync(ticket => ticket.Id == ticketId, cancellationToken);

    public async Task<TicketListResult> ListAsync(TicketListCriteria criteria, CancellationToken cancellationToken)
    {
        var matchingTickets = dbContext.Tickets.AsNoTracking();

        if (criteria.Status is { } status)
        {
            matchingTickets = matchingTickets.Where(ticket => ticket.Status == status);
        }

        if (criteria.TitleSearchText is { } titleSearchText)
        {
            // Contains escapes LIKE wildcards, so "%" and "_" match literally.
            matchingTickets = matchingTickets.Where(ticket => ticket.Title.Contains(titleSearchText));
        }

        var totalCount = await matchingTickets.CountAsync(cancellationToken);

        var tickets = await matchingTickets
            .OrderByDescending(ticket => ticket.CreatedAt)
            .ThenByDescending(ticket => ticket.Id)
            .Skip(criteria.RowsToSkip)
            .Take(criteria.PageSize)
            .ToListAsync(cancellationToken);

        return new TicketListResult(tickets, totalCount);
    }

    public async Task<IReadOnlyList<TicketStatusPriorityCount>> CountByStatusAndPriorityAsync(
        CancellationToken cancellationToken) =>
        await dbContext.Tickets
            .GroupBy(ticket => new { ticket.Status, ticket.Priority })
            .Select(ticketGroup => new TicketStatusPriorityCount(
                ticketGroup.Key.Status,
                ticketGroup.Key.Priority,
                ticketGroup.Count()))
            .ToListAsync(cancellationToken);

    public async Task<bool> TrySaveChangesAsync(CancellationToken cancellationToken)
    {
        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
            return true;
        }
        catch (DbUpdateConcurrencyException)
        {
            // Another request deleted the ticket after it was loaded.
            return false;
        }
    }

    public async Task<bool> TryDeleteAsync(int ticketId, CancellationToken cancellationToken)
    {
        var deletedRowCount = await dbContext.Tickets
            .Where(ticket => ticket.Id == ticketId)
            .ExecuteDeleteAsync(cancellationToken);

        return deletedRowCount > 0;
    }
}
