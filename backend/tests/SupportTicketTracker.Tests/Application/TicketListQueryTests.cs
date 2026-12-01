using SupportTicketTracker.Application.Tickets;

namespace SupportTicketTracker.Tests.Application;

public sealed class TicketListQueryTests
{
    [Theory]
    [InlineData(1, 20, 0)]
    [InlineData(3, 20, 40)]
    [InlineData(TicketListQuery.MaxPage, TicketListQuery.MaxPageSize, 2_147_483_500)]
    public void Skip_IsTheNumberOfTicketsOnEarlierPages(int page, int pageSize, int expectedSkip)
    {
        var query = new TicketListQuery(status: null, search: null, page, pageSize);

        Assert.Equal(expectedSkip, query.Skip);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Search_WhenBlank_MeansNoSearch(string? search)
    {
        var query = new TicketListQuery(status: null, search, page: 1, pageSize: 20);

        Assert.Null(query.Search);
    }

    [Fact]
    public void Search_IsTrimmed()
    {
        var query = new TicketListQuery(status: null, search: "  printer ", page: 1, pageSize: 20);

        Assert.Equal("printer", query.Search);
    }

    [Theory]
    [InlineData(0, 20)]
    [InlineData(TicketListQuery.MaxPage + 1, 20)]
    [InlineData(1, 0)]
    [InlineData(1, TicketListQuery.MaxPageSize + 1)]
    public void Constructor_RejectsAPageOrPageSizeOutOfRange(int page, int pageSize)
    {
        Assert.Throws<ArgumentOutOfRangeException>(
            () => new TicketListQuery(status: null, search: null, page, pageSize));
    }
}
