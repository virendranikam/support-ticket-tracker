namespace SupportTicketTracker.Application.Tickets;

public sealed record TicketListResponse(IReadOnlyList<TicketResponse> Items, int Page, int PageSize, int TotalCount)
{
    public int TotalPages => (int)Math.Ceiling(TotalCount / (double)PageSize);
}
