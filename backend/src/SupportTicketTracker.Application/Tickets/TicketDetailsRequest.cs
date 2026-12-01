using System.ComponentModel.DataAnnotations;
using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Application.Tickets;

// Text is trimmed as it arrives, so the limits apply to what will be stored.
public abstract record TicketDetailsRequest
{
    [Required(ErrorMessage = "Title is required.")]
    [StringLength(Ticket.TitleMaxLength, ErrorMessage = "Title must be at most {1} characters.")]
    public string Title { get; init => field = value?.Trim() ?? string.Empty; } = string.Empty;

    [StringLength(Ticket.DescriptionMaxLength, ErrorMessage = "Description must be at most {1} characters.")]
    public string? Description { get; init => field = value?.Trim(); }
}
