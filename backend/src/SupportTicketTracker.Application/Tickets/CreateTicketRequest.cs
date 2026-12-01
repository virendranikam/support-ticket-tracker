using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Application.Tickets;

public sealed record CreateTicketRequest : TicketDetailsRequest
{
    public TicketStatus? Status { get; init; }

    public TicketPriority? Priority { get; init; }
}
