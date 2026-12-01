using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Application.Tickets;

public sealed class TicketListQuery
{
    public const int DefaultPageSize = 20;
    public const int MaxPageSize = 100;

    // Keeps Skip within the range of an int.
    public const int MaxPage = int.MaxValue / MaxPageSize;

    public TicketListQuery(TicketStatus? status, string? search, int page, int pageSize)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(page, 1);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(page, MaxPage);
        ArgumentOutOfRangeException.ThrowIfLessThan(pageSize, 1);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(pageSize, MaxPageSize);

        Status = status;
        Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim();
        Page = page;
        PageSize = pageSize;
    }

    public TicketStatus? Status { get; }

    public string? Search { get; }

    public int Page { get; }

    public int PageSize { get; }

    public int Skip => (Page - 1) * PageSize;
}
