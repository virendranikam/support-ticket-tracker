using System.ComponentModel.DataAnnotations;
using System.Net.Mime;
using Microsoft.AspNetCore.Mvc;
using SupportTicketTracker.Application.Tickets;
using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Api.Controllers;

[ApiController]
[Route("api/tickets")]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status503ServiceUnavailable, MediaTypeNames.Application.ProblemJson)]
public sealed class TicketsController(TicketManagementService ticketManagementService) : ControllerBase
{
    /// <summary>Creates a ticket.</summary>
    /// <remarks>Status defaults to <c>open</c> and priority to <c>medium</c> when they are omitted.</remarks>
    [HttpPost]
    [ProducesResponseType<TicketResponse>(StatusCodes.Status201Created, MediaTypeNames.Application.Json)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest, MediaTypeNames.Application.ProblemJson)]
    public async Task<ActionResult<TicketResponse>> CreateTicket(
        CreateTicketRequest request,
        CancellationToken cancellationToken)
    {
        var ticket = await ticketManagementService.CreateTicketAsync(request, cancellationToken);
        return CreatedAtAction(nameof(GetTicket), new { id = ticket.Id }, ticket);
    }

    /// <summary>Lists tickets, newest first.</summary>
    /// <param name="status">Only return tickets with this status.</param>
    /// <param name="titleSearchText">Only return tickets whose title contains this text.</param>
    /// <param name="page">Page number, starting at 1.</param>
    /// <param name="pageSize">Number of tickets per page, from 1 to 100.</param>
    [HttpGet]
    [ProducesResponseType<TicketListResponse>(StatusCodes.Status200OK, MediaTypeNames.Application.Json)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest, MediaTypeNames.Application.ProblemJson)]
    public async Task<ActionResult<TicketListResponse>> ListTickets(
        [FromQuery] TicketStatus? status,
        [FromQuery(Name = "search")]
        [StringLength(Ticket.TitleMaxLength, ErrorMessage = "search must be at most {1} characters.")]
        string? titleSearchText,
        [FromQuery]
        [Range(1, TicketListCriteria.MaxPage, ErrorMessage = "page must be between {1} and {2}.")]
        int page = 1,
        [FromQuery(Name = "page_size")]
        [Range(1, TicketListCriteria.MaxPageSize, ErrorMessage = "page_size must be between {1} and {2}.")]
        int pageSize = TicketListCriteria.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        var criteria = new TicketListCriteria(status, titleSearchText, page, pageSize);
        return await ticketManagementService.ListTicketsAsync(criteria, cancellationToken);
    }

    /// <summary>Returns the number of tickets per status and per priority.</summary>
    [HttpGet("summary")]
    [ProducesResponseType<TicketSummaryResponse>(StatusCodes.Status200OK, MediaTypeNames.Application.Json)]
    public async Task<ActionResult<TicketSummaryResponse>> GetTicketSummary(CancellationToken cancellationToken) =>
        await ticketManagementService.GetTicketSummaryAsync(cancellationToken);

    /// <summary>Returns a single ticket.</summary>
    [HttpGet("{id:int}")]
    [ProducesResponseType<TicketResponse>(StatusCodes.Status200OK, MediaTypeNames.Application.Json)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, MediaTypeNames.Application.ProblemJson)]
    public async Task<ActionResult<TicketResponse>> GetTicket(int id, CancellationToken cancellationToken)
    {
        var ticket = await ticketManagementService.GetTicketAsync(id, cancellationToken);
        return ticket is null ? TicketNotFound(id) : ticket;
    }

    /// <summary>Replaces a ticket's title, description, status and priority.</summary>
    [HttpPut("{id:int}")]
    [ProducesResponseType<TicketResponse>(StatusCodes.Status200OK, MediaTypeNames.Application.Json)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest, MediaTypeNames.Application.ProblemJson)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, MediaTypeNames.Application.ProblemJson)]
    public async Task<ActionResult<TicketResponse>> UpdateTicket(
        int id,
        UpdateTicketRequest request,
        CancellationToken cancellationToken)
    {
        var ticket = await ticketManagementService.UpdateTicketAsync(id, request, cancellationToken);
        return ticket is null ? TicketNotFound(id) : ticket;
    }

    /// <summary>Changes a ticket's status and leaves its other fields untouched.</summary>
    [HttpPatch("{id:int}/status")]
    [ProducesResponseType<TicketResponse>(StatusCodes.Status200OK, MediaTypeNames.Application.Json)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest, MediaTypeNames.Application.ProblemJson)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, MediaTypeNames.Application.ProblemJson)]
    public async Task<ActionResult<TicketResponse>> ChangeTicketStatus(
        int id,
        ChangeTicketStatusRequest request,
        CancellationToken cancellationToken)
    {
        var ticket = await ticketManagementService.ChangeTicketStatusAsync(id, request, cancellationToken);
        return ticket is null ? TicketNotFound(id) : ticket;
    }

    /// <summary>Deletes a ticket.</summary>
    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, MediaTypeNames.Application.ProblemJson)]
    public async Task<IActionResult> DeleteTicket(int id, CancellationToken cancellationToken)
    {
        var deleted = await ticketManagementService.DeleteTicketAsync(id, cancellationToken);
        return deleted ? NoContent() : TicketNotFound(id);
    }

    private ObjectResult TicketNotFound(int id) => Problem(
        statusCode: StatusCodes.Status404NotFound,
        title: "Ticket not found",
        detail: $"No ticket with id {id} exists.");
}
