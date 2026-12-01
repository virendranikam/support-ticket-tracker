using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Application.Tickets;

public sealed record TicketPage(IReadOnlyList<Ticket> Items, int TotalCount);
