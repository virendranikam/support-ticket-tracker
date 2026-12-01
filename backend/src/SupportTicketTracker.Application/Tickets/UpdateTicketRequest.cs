using System.ComponentModel.DataAnnotations;
using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Application.Tickets;

public sealed record UpdateTicketRequest : TicketDetailsRequest
{
    // Nullable so that a missing value fails validation instead of becoming the enum default.
    [Required(ErrorMessage = "Status is required.")]
    public TicketStatus? Status { get; init; }

    [Required(ErrorMessage = "Priority is required.")]
    public TicketPriority? Priority { get; init; }
}
