using TicketTracker.Domain.Tickets;

namespace TicketTracker.Application.Tickets;

/// <summary>
/// The filter, search term and page requested from the ticket list. It validates itself, so the
/// repository can rely on <see cref="Skip"/> being a valid, non-overflowing row offset.
/// </summary>
public sealed class TicketListQuery
{
    public const int DefaultPageSize = 20;
    public const int MaxPageSize = 100;

    /// <summary>The highest page whose row offset still fits in an <see cref="int"/> at <see cref="MaxPageSize"/>.</summary>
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

    /// <summary>Text the title must contain, or <c>null</c> when no search was requested.</summary>
    public string? Search { get; }

    public int Page { get; }

    public int PageSize { get; }

    public int Skip => (Page - 1) * PageSize;
}
