using System.ComponentModel.DataAnnotations;
using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Application.Tickets;

public sealed record CreateTicketRequest
{
    [Required(ErrorMessage = "Title is required.")]
    [StringLength(Ticket.TitleMaxLength, ErrorMessage = "Title must be at most {1} characters.")]
    public string Title { get; init; } = string.Empty;

    [StringLength(Ticket.DescriptionMaxLength, ErrorMessage = "Description must be at most {1} characters.")]
    public string? Description { get; init; }

    public TicketStatus? Status { get; init; }

    public TicketPriority? Priority { get; init; }
}
