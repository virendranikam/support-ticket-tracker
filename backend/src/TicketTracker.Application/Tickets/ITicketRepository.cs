using TicketTracker.Domain.Tickets;

namespace TicketTracker.Application.Tickets;

/// <summary>
/// The persistence operations the ticket use cases need. The application layer owns this
/// interface and the infrastructure layer implements it, so use cases do not depend on EF Core.
/// </summary>
public interface ITicketRepository
{
    /// <summary>Saves a new ticket. Its <see cref="Ticket.Id"/> is assigned when this completes.</summary>
    Task AddAsync(Ticket ticket, CancellationToken cancellationToken);

    Task<Ticket?> FindByIdAsync(int id, CancellationToken cancellationToken);

    Task<TicketPage> GetPageAsync(TicketListQuery query, CancellationToken cancellationToken);

    /// <summary>Saves changes made to a ticket returned by <see cref="FindByIdAsync"/>.</summary>
    /// <returns><c>false</c> if the ticket was deleted in the meantime.</returns>
    Task<bool> UpdateAsync(Ticket ticket, CancellationToken cancellationToken);

    /// <returns><c>false</c> if no ticket has this id.</returns>
    Task<bool> DeleteAsync(int id, CancellationToken cancellationToken);

    /// <summary>Counts tickets per status and priority combination. The grouping runs in the database.</summary>
    Task<IReadOnlyList<TicketGroupCount>> CountByStatusAndPriorityAsync(CancellationToken cancellationToken);
}
