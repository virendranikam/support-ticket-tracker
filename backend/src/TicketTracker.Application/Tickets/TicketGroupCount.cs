using TicketTracker.Domain.Tickets;

namespace TicketTracker.Application.Tickets;

/// <summary>The number of tickets that share one status and priority combination.</summary>
public sealed record TicketGroupCount(TicketStatus Status, TicketPriority Priority, int Count);
