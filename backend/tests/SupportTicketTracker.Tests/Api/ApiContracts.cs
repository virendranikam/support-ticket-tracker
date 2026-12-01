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

public sealed record PagedDto<T>(IReadOnlyList<T> Items, int Page, int PageSize, int TotalCount, int TotalPages);

public sealed record SummaryDto(int Total, IReadOnlyList<StatusCountDto> ByStatus, IReadOnlyList<PriorityCountDto> ByPriority);

public sealed record StatusCountDto(string Status, int Count);

public sealed record PriorityCountDto(string Priority, int Count);
