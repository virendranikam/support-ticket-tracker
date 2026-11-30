namespace TicketTracker.Tests.Api;

// The JSON contract as a client sees it. Status and priority are plain strings on purpose, so the
// tests assert the exact values on the wire rather than the API's own enum types.

public sealed record TicketDto(
    int Id,
    string Title,
    string? Description,
    string Status,
    string Priority,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt);

public sealed record PagedDto<T>(IReadOnlyList<T> Items, int Page, int PageSize, int TotalCount, int TotalPages);

public sealed record SummaryDto(int Total, IReadOnlyList<StatusCountDto> ByStatus, IReadOnlyList<PriorityCountDto> ByPriority);

public sealed record StatusCountDto(string Status, int Count);

public sealed record PriorityCountDto(string Priority, int Count);
