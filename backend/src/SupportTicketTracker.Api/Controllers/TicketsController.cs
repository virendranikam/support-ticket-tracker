using System.ComponentModel.DataAnnotations;
using System.Net.Mime;
using Microsoft.AspNetCore.Mvc;
using SupportTicketTracker.Application.Common;
using SupportTicketTracker.Application.Tickets;
using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Api.Controllers;

[ApiController]
[Route("api/tickets")]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status503ServiceUnavailable, MediaTypeNames.Application.ProblemJson)]
public sealed class TicketsController(TicketService ticketService) : ControllerBase
{
    /// <summary>Creates a ticket.</summary>
    /// <remarks>Status defaults to <c>open</c> and priority to <c>medium</c> when they are omitted.</remarks>
    [HttpPost]
    [ProducesResponseType<TicketResponse>(StatusCodes.Status201Created, MediaTypeNames.Application.Json)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest, MediaTypeNames.Application.ProblemJson)]
    public async Task<ActionResult<TicketResponse>> Create(
        CreateTicketRequest request,
        CancellationToken cancellationToken)
    {
        var ticket = await ticketService.CreateAsync(request, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id = ticket.Id }, ticket);
    }

    /// <summary>Lists tickets, newest first.</summary>
    /// <param name="status">Only return tickets with this status.</param>
    /// <param name="search">Only return tickets whose title contains this text.</param>
    /// <param name="page">Page number, starting at 1.</param>
    /// <param name="pageSize">Number of tickets per page, from 1 to 100.</param>
    [HttpGet]
    [ProducesResponseType<PagedResponse<TicketResponse>>(StatusCodes.Status200OK, MediaTypeNames.Application.Json)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest, MediaTypeNames.Application.ProblemJson)]
    public async Task<ActionResult<PagedResponse<TicketResponse>>> List(
        [FromQuery] TicketStatus? status,
        [FromQuery]
        [StringLength(Ticket.TitleMaxLength, ErrorMessage = "search must be at most {1} characters.")]
        string? search,
        [FromQuery]
        [Range(1, TicketListQuery.MaxPage, ErrorMessage = "page must be between {1} and {2}.")]
        int page = 1,
        [FromQuery(Name = "page_size")]
        [Range(1, TicketListQuery.MaxPageSize, ErrorMessage = "page_size must be between {1} and {2}.")]
        int pageSize = TicketListQuery.DefaultPageSize,
        CancellationToken cancellationToken = default)
    {
        var query = new TicketListQuery(status, search, page, pageSize);
        return await ticketService.ListAsync(query, cancellationToken);
    }

    /// <summary>Returns the number of tickets per status and per priority.</summary>
    [HttpGet("summary")]
    [ProducesResponseType<TicketSummaryResponse>(StatusCodes.Status200OK, MediaTypeNames.Application.Json)]
    public async Task<ActionResult<TicketSummaryResponse>> GetSummary(CancellationToken cancellationToken) =>
        await ticketService.GetSummaryAsync(cancellationToken);

    /// <summary>Returns a single ticket.</summary>
    [HttpGet("{id:int}")]
    [ProducesResponseType<TicketResponse>(StatusCodes.Status200OK, MediaTypeNames.Application.Json)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, MediaTypeNames.Application.ProblemJson)]
    public async Task<ActionResult<TicketResponse>> GetById(int id, CancellationToken cancellationToken)
    {
        var ticket = await ticketService.GetAsync(id, cancellationToken);
        return ticket is null ? TicketNotFound(id) : ticket;
    }

    /// <summary>Replaces a ticket's title, description, status and priority.</summary>
    [HttpPut("{id:int}")]
    [ProducesResponseType<TicketResponse>(StatusCodes.Status200OK, MediaTypeNames.Application.Json)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest, MediaTypeNames.Application.ProblemJson)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, MediaTypeNames.Application.ProblemJson)]
    public async Task<ActionResult<TicketResponse>> Update(
        int id,
        UpdateTicketRequest request,
        CancellationToken cancellationToken)
    {
        var ticket = await ticketService.UpdateAsync(id, request, cancellationToken);
        return ticket is null ? TicketNotFound(id) : ticket;
    }

    /// <summary>Changes a ticket's status and leaves its other fields untouched.</summary>
    [HttpPatch("{id:int}/status")]
    [ProducesResponseType<TicketResponse>(StatusCodes.Status200OK, MediaTypeNames.Application.Json)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest, MediaTypeNames.Application.ProblemJson)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, MediaTypeNames.Application.ProblemJson)]
    public async Task<ActionResult<TicketResponse>> ChangeStatus(
        int id,
        ChangeTicketStatusRequest request,
        CancellationToken cancellationToken)
    {
        var ticket = await ticketService.ChangeStatusAsync(id, request, cancellationToken);
        return ticket is null ? TicketNotFound(id) : ticket;
    }

    /// <summary>Deletes a ticket.</summary>
    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, MediaTypeNames.Application.ProblemJson)]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        var deleted = await ticketService.DeleteAsync(id, cancellationToken);
        return deleted ? NoContent() : TicketNotFound(id);
    }

    private ObjectResult TicketNotFound(int id) => Problem(
        statusCode: StatusCodes.Status404NotFound,
        title: "Ticket not found",
        detail: $"No ticket with id {id} exists.");
}
