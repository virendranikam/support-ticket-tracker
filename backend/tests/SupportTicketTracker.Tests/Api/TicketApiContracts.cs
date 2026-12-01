namespace SupportTicketTracker.Tests.Api;

// Status and priority are strings so that the tests assert the values on the wire.

public sealed record TicketDto(
    int Id,
    string Title,
    string? Description,
    string Status,
    string Priority,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt);

public sealed record TicketListDto(IReadOnlyList<TicketDto> Items, int Page, int PageSize, int TotalCount, int TotalPages);

public sealed record TicketSummaryDto(int Total, IReadOnlyList<TicketStatusCountDto> ByStatus, IReadOnlyList<TicketPriorityCountDto> ByPriority);

public sealed record TicketStatusCountDto(string Status, int Count);

public sealed record TicketPriorityCountDto(string Priority, int Count);
