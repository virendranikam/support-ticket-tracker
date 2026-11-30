using TicketTracker.Domain.Tickets;

namespace TicketTracker.Application.Tickets;

/// <summary>Ticket counts per status and per priority. Every status and priority is listed, including those with no tickets.</summary>
public sealed record TicketSummaryResponse(
    int Total,
    IReadOnlyList<StatusCount> ByStatus,
    IReadOnlyList<PriorityCount> ByPriority);

public sealed record StatusCount(TicketStatus Status, int Count);

public sealed record PriorityCount(TicketPriority Priority, int Count);
