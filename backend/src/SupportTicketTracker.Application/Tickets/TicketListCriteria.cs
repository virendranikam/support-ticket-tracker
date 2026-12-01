using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Application.Tickets;

public sealed class TicketListCriteria
{
    public const int DefaultPageSize = 20;
    public const int MaxPageSize = 100;

    // Keeps RowsToSkip within the range of an int.
    public const int MaxPage = int.MaxValue / MaxPageSize;

    public TicketListCriteria(TicketStatus? status, string? titleSearchText, int page, int pageSize)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(page, 1);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(page, MaxPage);
        ArgumentOutOfRangeException.ThrowIfLessThan(pageSize, 1);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(pageSize, MaxPageSize);

        Status = status;
        TitleSearchText = string.IsNullOrWhiteSpace(titleSearchText) ? null : titleSearchText.Trim();
        Page = page;
        PageSize = pageSize;
    }

    public TicketStatus? Status { get; }

    public string? TitleSearchText { get; }

    public int Page { get; }

    public int PageSize { get; }

    public int RowsToSkip => (Page - 1) * PageSize;
}
