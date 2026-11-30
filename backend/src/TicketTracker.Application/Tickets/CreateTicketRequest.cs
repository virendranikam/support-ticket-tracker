using System.ComponentModel.DataAnnotations;
using TicketTracker.Domain.Tickets;

namespace TicketTracker.Application.Tickets;

public sealed record CreateTicketRequest
{
    [Required(ErrorMessage = "Title is required.")]
    [StringLength(Ticket.TitleMaxLength, ErrorMessage = "Title must be at most {1} characters.")]
    public string Title { get; init; } = string.Empty;

    [StringLength(Ticket.DescriptionMaxLength, ErrorMessage = "Description must be at most {1} characters.")]
    public string? Description { get; init; }

    /// <summary>Defaults to <c>open</c> when omitted.</summary>
    public TicketStatus? Status { get; init; }

    /// <summary>Defaults to <c>medium</c> when omitted.</summary>
    public TicketPriority? Priority { get; init; }
}
