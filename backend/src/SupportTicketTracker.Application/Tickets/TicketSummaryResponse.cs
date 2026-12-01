using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Application.Tickets;

public sealed record TicketSummaryResponse(
    int Total,
    IReadOnlyList<TicketStatusCount> ByStatus,
    IReadOnlyList<TicketPriorityCount> ByPriority);

public sealed record TicketStatusCount(TicketStatus Status, int Count);

public sealed record TicketPriorityCount(TicketPriority Priority, int Count);
