using TicketTracker.Domain.Tickets;

namespace TicketTracker.Application.Tickets;

public sealed record TicketGroupCount(TicketStatus Status, TicketPriority Priority, int Count);
