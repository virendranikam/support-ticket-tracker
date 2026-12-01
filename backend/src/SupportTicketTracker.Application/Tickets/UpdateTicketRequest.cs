using System.ComponentModel.DataAnnotations;
using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Application.Tickets;

public sealed record UpdateTicketRequest
{
    [Required(ErrorMessage = "Title is required.")]
    [StringLength(Ticket.TitleMaxLength, ErrorMessage = "Title must be at most {1} characters.")]
    public string Title { get; init; } = string.Empty;

    [StringLength(Ticket.DescriptionMaxLength, ErrorMessage = "Description must be at most {1} characters.")]
    public string? Description { get; init; }

    // Nullable so that a missing value fails validation instead of becoming the enum default.
    [Required(ErrorMessage = "Status is required.")]
    public TicketStatus? Status { get; init; }

    [Required(ErrorMessage = "Priority is required.")]
    public TicketPriority? Priority { get; init; }
}
