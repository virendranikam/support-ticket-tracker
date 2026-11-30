using System.ComponentModel.DataAnnotations;
using TicketTracker.Domain.Tickets;

namespace TicketTracker.Application.Tickets;

public sealed record ChangeTicketStatusRequest
{
    [Required(ErrorMessage = "Status is required.")]
    public TicketStatus? Status { get; init; }
}
