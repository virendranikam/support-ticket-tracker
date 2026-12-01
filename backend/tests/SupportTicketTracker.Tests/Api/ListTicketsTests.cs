using System.Net;

namespace SupportTicketTracker.Tests.Api;

public sealed class ListTicketsTests(SupportTicketTrackerApiFactory factory) : TicketApiTestBase(factory)
{
    [Fact]
    public async Task List_WithoutFilters_ReturnsAllTicketsNewestFirst()
    {
        await CreateTicketAsync("First");
        Factory.Clock.Advance(TimeSpan.FromMinutes(1));
        await CreateTicketAsync("Second");
        Factory.Clock.Advance(TimeSpan.FromMinutes(1));
        await CreateTicketAsync("Third");

        var page = await ListAsync("/api/tickets");

        Assert.Equal(["Third", "Second", "First"], page.Items.Select(ticket => ticket.Title));
        Assert.Equal(3, page.TotalCount);
    }

    [Fact]
    public async Task List_FilteredByStatus_ReturnsOnlyTicketsWithThatStatus()
    {
        await CreateTicketAsync("Open ticket", status: "open");
        await CreateTicketAsync("Ticket in progress", status: "in_progress");
        await CreateTicketAsync("Closed ticket", status: "closed");

        var page = await ListAsync("/api/tickets?status=in_progress");

        var ticket = Assert.Single(page.Items);
        Assert.Equal("Ticket in progress", ticket.Title);
        Assert.Equal(1, page.TotalCount);
    }

    [Fact]
    public async Task List_SearchingByTitle_MatchesPartOfTheTitleIgnoringCase()
    {
        await CreateTicketAsync("Printer on floor 3 is offline");
        await CreateTicketAsync("Cannot print invoices");
        await CreateTicketAsync("VPN keeps disconnecting");

        var page = await ListAsync("/api/tickets?search=PRINT");

        Assert.Equal(
            ["Cannot print invoices", "Printer on floor 3 is offline"],
            page.Items.Select(ticket => ticket.Title).Order());
    }

    [Fact]
    public async Task List_SearchingForWildcardCharacters_MatchesThemLiterally()
    {
        await CreateTicketAsync("Disk is 100% full");
        await CreateTicketAsync("Disk is 100 GB");
        await CreateTicketAsync("Rename file_v2");
        await CreateTicketAsync("Rename fileXv2");
        await CreateTicketAsync("Error [42] on save");

        var percentMatches = await ListAsync("/api/tickets?search=100%25");
        var underscoreMatches = await ListAsync("/api/tickets?search=file_v2");

        Assert.Equal("Disk is 100% full", Assert.Single(percentMatches.Items).Title);
        Assert.Equal("Rename file_v2", Assert.Single(underscoreMatches.Items).Title);
        var bracketMatches = await ListAsync("/api/tickets?search=%5B42%5D");
        Assert.Equal("Error [42] on save", Assert.Single(bracketMatches.Items).Title);
    }

    [Fact]
    public async Task List_WithStatusAndSearch_AppliesBoth()
    {
        await CreateTicketAsync("Printer offline", status: "open");
        await CreateTicketAsync("Printer out of toner", status: "closed");
        await CreateTicketAsync("Laptop will not boot", status: "open");

        var page = await ListAsync("/api/tickets?status=open&search=printer");

        Assert.Equal("Printer offline", Assert.Single(page.Items).Title);
    }

    [Fact]
    public async Task List_SplitsResultsIntoPages()
    {
        foreach (var number in Enumerable.Range(1, 5))
        {
            await CreateTicketAsync($"Ticket {number}");
            Factory.Clock.Advance(TimeSpan.FromMinutes(1));
        }

        var firstPage = await ListAsync("/api/tickets?page=1&page_size=2");
        var lastPage = await ListAsync("/api/tickets?page=3&page_size=2");
        var pageBeyondTheEnd = await ListAsync("/api/tickets?page=4&page_size=2");

        Assert.Equal(["Ticket 5", "Ticket 4"], firstPage.Items.Select(ticket => ticket.Title));
        Assert.Equal((1, 2, 5, 3), (firstPage.Page, firstPage.PageSize, firstPage.TotalCount, firstPage.TotalPages));
        Assert.Equal(["Ticket 1"], lastPage.Items.Select(ticket => ticket.Title));
        Assert.Empty(pageBeyondTheEnd.Items);
        Assert.Equal(5, pageBeyondTheEnd.TotalCount);
    }

    [Fact]
    public async Task List_WithTicketsCreatedAtTheSameMoment_ReturnsTheLatestIdFirst()
    {
        await CreateTicketAsync("First");
        await CreateTicketAsync("Second");

        var page = await ListAsync("/api/tickets");

        Assert.Equal(["Second", "First"], page.Items.Select(ticket => ticket.Title));
    }

    [Fact]
    public async Task List_WithAnEmptyStatus_DoesNotFilter()
    {
        await CreateTicketAsync("Open ticket", status: "open");
        await CreateTicketAsync("Closed ticket", status: "closed");

        Assert.Equal(2, (await ListAsync("/api/tickets?status=")).TotalCount);
    }

    [Fact]
    public async Task List_WithoutPagingParameters_UsesTheDefaultPageSize()
    {
        var page = await ListAsync("/api/tickets");

        Assert.Equal((1, 20), (page.Page, page.PageSize));
    }

    [Theory]
    [InlineData("status=done", "status")]
    [InlineData("status=InProgress", "status")]
    [InlineData("status=1", "status")]
    [InlineData("page=0", "page")]
    [InlineData("page=abc", "page")]
    [InlineData("page=21474837", "page")]
    [InlineData("page=99999999999", "page")]
    [InlineData("page_size=0", "page_size")]
    [InlineData("page_size=101", "page_size")]
    public async Task List_WithAnInvalidQuery_Returns400NamingTheParameter(string queryString, string expectedField)
    {
        var response = await Client.GetAsync($"/api/tickets?{queryString}");

        Assert.Equal([expectedField], await ReadInvalidFieldsAsync(response));
    }

    [Fact]
    public async Task List_WithASearchTermLongerThanATitle_Returns400()
    {
        var response = await Client.GetAsync($"/api/tickets?search={new string('a', 121)}");

        Assert.Equal(["search"], await ReadInvalidFieldsAsync(response));
    }

    private async Task<TicketListDto> ListAsync(string url)
    {
        var response = await Client.GetAsync(url);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await ReadBodyAsync<TicketListDto>(response);
    }
}
