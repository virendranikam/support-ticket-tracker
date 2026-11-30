using TicketTracker.Domain.Tickets;

namespace TicketTracker.Application.Tickets;

/// <summary>One page of tickets plus the number of tickets matching the query across all pages.</summary>
public sealed record TicketPage(IReadOnlyList<Ticket> Items, int TotalCount);
