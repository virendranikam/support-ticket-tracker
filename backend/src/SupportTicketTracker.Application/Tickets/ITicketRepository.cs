using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Application.Tickets;

public interface ITicketRepository
{
    Task CreateAsync(Ticket ticket, CancellationToken cancellationToken);

    Task<Ticket?> FindByIdAsync(int ticketId, CancellationToken cancellationToken);

    Task<TicketListResult> ListAsync(TicketListCriteria criteria, CancellationToken cancellationToken);

    Task<IReadOnlyList<TicketStatusPriorityCount>> CountByStatusAndPriorityAsync(CancellationToken cancellationToken);

    /// <returns><c>false</c> if a modified ticket was deleted in the meantime.</returns>
    Task<bool> TrySaveChangesAsync(CancellationToken cancellationToken);

    /// <returns><c>false</c> if no ticket has this id.</returns>
    Task<bool> TryDeleteAsync(int ticketId, CancellationToken cancellationToken);
}
