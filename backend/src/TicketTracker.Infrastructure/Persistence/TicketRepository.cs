using Microsoft.EntityFrameworkCore;
using TicketTracker.Application.Tickets;
using TicketTracker.Domain.Tickets;

namespace TicketTracker.Infrastructure.Persistence;

internal sealed class TicketRepository(TicketTrackerDbContext dbContext) : ITicketRepository
{
    public async Task AddAsync(Ticket ticket, CancellationToken cancellationToken)
    {
        dbContext.Tickets.Add(ticket);
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    public Task<Ticket?> FindByIdAsync(int id, CancellationToken cancellationToken) =>
        dbContext.Tickets.FirstOrDefaultAsync(ticket => ticket.Id == id, cancellationToken);

    public async Task<TicketPage> GetPageAsync(TicketListQuery query, CancellationToken cancellationToken)
    {
        var matchingTickets = dbContext.Tickets.AsNoTracking();

        if (query.Status is { } status)
        {
            matchingTickets = matchingTickets.Where(ticket => ticket.Status == status);
        }

        if (query.Search is { } search)
        {
            // EF Core sends the term as a parameter and escapes LIKE wildcards, so "%" and "_" match literally.
            matchingTickets = matchingTickets.Where(ticket => ticket.Title.Contains(search));
        }

        var totalCount = await matchingTickets.CountAsync(cancellationToken);

        var items = await matchingTickets
            .OrderByDescending(ticket => ticket.CreatedAt)
            .ThenByDescending(ticket => ticket.Id)
            .Skip(query.Skip)
            .Take(query.PageSize)
            .ToListAsync(cancellationToken);

        return new TicketPage(items, totalCount);
    }

    public async Task<bool> UpdateAsync(Ticket ticket, CancellationToken cancellationToken)
    {
        try
        {
            // The ticket was loaded through this context, so change tracking already holds the edits.
            await dbContext.SaveChangesAsync(cancellationToken);
            return true;
        }
        catch (DbUpdateConcurrencyException)
        {
            // The UPDATE matched no row: another request deleted the ticket after it was loaded.
            return false;
        }
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken cancellationToken)
    {
        var deletedRows = await dbContext.Tickets
            .Where(ticket => ticket.Id == id)
            .ExecuteDeleteAsync(cancellationToken);

        return deletedRows > 0;
    }

    public async Task<IReadOnlyList<TicketGroupCount>> CountByStatusAndPriorityAsync(CancellationToken cancellationToken) =>
        await dbContext.Tickets
            .GroupBy(ticket => new { ticket.Status, ticket.Priority })
            .Select(group => new TicketGroupCount(group.Key.Status, group.Key.Priority, group.Count()))
            .ToListAsync(cancellationToken);
}
