using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Application.Tickets;

public sealed record TicketGroupCount(TicketStatus Status, TicketPriority Priority, int Count);
