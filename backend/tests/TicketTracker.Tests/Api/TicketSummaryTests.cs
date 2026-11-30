using System.Net;

namespace TicketTracker.Tests.Api;

public sealed class TicketSummaryTests(TicketTrackerApiFactory factory) : ApiTestBase(factory)
{
    [Fact]
    public async Task Summary_CountsTicketsPerStatusAndPerPriority()
    {
        await CreateTicketAsync("A", status: "open", priority: "high");
        await CreateTicketAsync("B", status: "open", priority: "low");
        await CreateTicketAsync("C", status: "open", priority: "high");
        await CreateTicketAsync("D", status: "closed", priority: "high");

        var summary = await GetSummaryAsync();

        Assert.Equal(4, summary.Total);
        Assert.Equal(
            [new("open", 3), new("in_progress", 0), new("closed", 1)],
            summary.ByStatus);
        Assert.Equal(
            [new("low", 1), new("medium", 0), new("high", 3)],
            summary.ByPriority);
    }

    [Fact]
    public async Task Summary_WithNoTickets_ListsEveryStatusAndPriorityWithZero()
    {
        var summary = await GetSummaryAsync();

        Assert.Equal(0, summary.Total);
        Assert.Equal(["open", "in_progress", "closed"], summary.ByStatus.Select(count => count.Status));
        Assert.Equal(["low", "medium", "high"], summary.ByPriority.Select(count => count.Priority));
        Assert.All(summary.ByStatus, count => Assert.Equal(0, count.Count));
        Assert.All(summary.ByPriority, count => Assert.Equal(0, count.Count));
    }

    [Fact]
    public async Task Summary_IsComputedByOneAggregateQueryInTheDatabase()
    {
        await CreateTicketAsync("A");
        await CreateTicketAsync("B", status: "closed");
        Factory.ExecutedSql.Clear();

        await GetSummaryAsync();

        // One GROUP BY query, so the counting happens in SQL Server and no ticket rows are loaded.
        var sql = Assert.Single(Factory.ExecutedSql.Commands);
        Assert.Contains("COUNT(*)", sql);
        Assert.Contains("GROUP BY", sql);
    }

    private async Task<SummaryDto> GetSummaryAsync()
    {
        var response = await Client.GetAsync("/api/tickets/summary");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await ReadAsync<SummaryDto>(response);
    }
}
