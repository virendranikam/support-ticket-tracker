using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Application.Tickets;

public interface ITicketRepository
{
    Task AddAsync(Ticket ticket, CancellationToken cancellationToken);

    Task<Ticket?> FindByIdAsync(int id, CancellationToken cancellationToken);

    Task<TicketPage> GetPageAsync(TicketListQuery query, CancellationToken cancellationToken);

    /// <returns><c>false</c> if a modified ticket was deleted in the meantime.</returns>
    Task<bool> SaveChangesAsync(CancellationToken cancellationToken);

    /// <returns><c>false</c> if no ticket has this id.</returns>
    Task<bool> DeleteAsync(int id, CancellationToken cancellationToken);

    Task<IReadOnlyList<TicketGroupCount>> CountByStatusAndPriorityAsync(CancellationToken cancellationToken);
}
