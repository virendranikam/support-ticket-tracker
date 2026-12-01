using System.ComponentModel.DataAnnotations;
using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Application.Tickets;

public sealed record ChangeTicketStatusRequest
{
    [Required(ErrorMessage = "Status is required.")]
    public TicketStatus? Status { get; init; }
}
