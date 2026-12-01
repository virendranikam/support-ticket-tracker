using TicketTracker.Domain.Tickets;

namespace TicketTracker.Application.Tickets;

public sealed record TicketPage(IReadOnlyList<Ticket> Items, int TotalCount);
