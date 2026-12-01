using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Application.Tickets;

public sealed record TicketListResult(IReadOnlyList<Ticket> Tickets, int TotalCount);
