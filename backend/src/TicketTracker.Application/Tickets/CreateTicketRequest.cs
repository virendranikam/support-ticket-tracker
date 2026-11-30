using System.ComponentModel.DataAnnotations;
using TicketTracker.Domain.Tickets;

namespace TicketTracker.Application.Tickets;

public sealed record CreateTicketRequest
{
    [Required]
    [StringLength(Ticket.TitleMaxLength)]
    public string Title { get; init; } = string.Empty;

    [StringLength(Ticket.DescriptionMaxLength)]
    public string? Description { get; init; }

    /// <summary>Defaults to <c>open</c> when omitted.</summary>
    public TicketStatus? Status { get; init; }

    /// <summary>Defaults to <c>medium</c> when omitted.</summary>
    public TicketPriority? Priority { get; init; }
}
