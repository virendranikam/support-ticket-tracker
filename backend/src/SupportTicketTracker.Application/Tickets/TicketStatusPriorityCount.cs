using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Application.Tickets;

public sealed record TicketStatusPriorityCount(TicketStatus Status, TicketPriority Priority, int Count);
