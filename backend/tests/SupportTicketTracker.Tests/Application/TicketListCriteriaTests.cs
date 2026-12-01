using SupportTicketTracker.Application.Tickets;

namespace SupportTicketTracker.Tests.Application;

public sealed class TicketListCriteriaTests
{
    [Theory]
    [InlineData(1, 20, 0)]
    [InlineData(3, 20, 40)]
    [InlineData(TicketListCriteria.MaxPage, TicketListCriteria.MaxPageSize, 2_147_483_500)]
    public void RowsToSkip_IsTheNumberOfTicketsOnEarlierPages(int page, int pageSize, int expectedRowsToSkip)
    {
        var criteria = new TicketListCriteria(status: null, titleSearchText: null, page, pageSize);

        Assert.Equal(expectedRowsToSkip, criteria.RowsToSkip);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void TitleSearchText_WhenBlank_MeansNoSearch(string? search)
    {
        var criteria = new TicketListCriteria(status: null, search, page: 1, pageSize: 20);

        Assert.Null(criteria.TitleSearchText);
    }

    [Fact]
    public void TitleSearchText_IsTrimmed()
    {
        var criteria = new TicketListCriteria(status: null, titleSearchText: "  printer ", page: 1, pageSize: 20);

        Assert.Equal("printer", criteria.TitleSearchText);
    }

    [Theory]
    [InlineData(0, 20)]
    [InlineData(TicketListCriteria.MaxPage + 1, 20)]
    [InlineData(1, 0)]
    [InlineData(1, TicketListCriteria.MaxPageSize + 1)]
    public void Constructor_RejectsAPageOrPageSizeOutOfRange(int page, int pageSize)
    {
        Assert.Throws<ArgumentOutOfRangeException>(
            () => new TicketListCriteria(status: null, titleSearchText: null, page, pageSize));
    }
}
