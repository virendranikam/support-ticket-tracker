using System.ComponentModel.DataAnnotations;
using TicketTracker.Domain.Tickets;

namespace TicketTracker.Application.Tickets;

/// <summary>
/// Full replacement of a ticket's editable fields. Status and priority are nullable only so that a
/// missing value is reported as a validation error instead of silently becoming the enum default.
/// </summary>
public sealed record UpdateTicketRequest
{
    [Required(ErrorMessage = "Title is required.")]
    [StringLength(Ticket.TitleMaxLength, ErrorMessage = "Title must be at most {1} characters.")]
    public string Title { get; init; } = string.Empty;

    [StringLength(Ticket.DescriptionMaxLength, ErrorMessage = "Description must be at most {1} characters.")]
    public string? Description { get; init; }

    [Required(ErrorMessage = "Status is required.")]
    public TicketStatus? Status { get; init; }

    [Required(ErrorMessage = "Priority is required.")]
    public TicketPriority? Priority { get; init; }
}
