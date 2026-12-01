using TicketTracker.Domain.Tickets;

namespace TicketTracker.Application.Tickets;

public sealed record TicketSummaryResponse(
    int Total,
    IReadOnlyList<StatusCount> ByStatus,
    IReadOnlyList<PriorityCount> ByPriority);

public sealed record StatusCount(TicketStatus Status, int Count);

public sealed record PriorityCount(TicketPriority Priority, int Count);
