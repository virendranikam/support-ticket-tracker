using System.ComponentModel.DataAnnotations;
using TicketTracker.Domain.Tickets;

namespace TicketTracker.Application.Tickets;

/// <summary>
/// Full replacement of a ticket's editable fields. Status and priority are nullable only so that a
/// missing value is reported as a validation error instead of silently becoming the enum default.
/// </summary>
public sealed record UpdateTicketRequest
{
    [Required]
    [StringLength(Ticket.TitleMaxLength)]
    public string Title { get; init; } = string.Empty;

    [StringLength(Ticket.DescriptionMaxLength)]
    public string? Description { get; init; }

    [Required]
    public TicketStatus? Status { get; init; }

    [Required]
    public TicketPriority? Priority { get; init; }
}
