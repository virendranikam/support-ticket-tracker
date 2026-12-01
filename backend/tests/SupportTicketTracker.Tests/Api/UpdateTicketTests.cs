using System.Net;
using System.Net.Http.Json;

namespace SupportTicketTracker.Tests.Api;

public sealed class UpdateTicketTests(SupportTicketTrackerApiFactory factory) : TicketApiTestBase(factory)
{
    [Fact]
    public async Task Update_AnExistingTicket_ReplacesItsFieldsAndAdvancesUpdatedAt()
    {
        var created = await CreateTicketAsync("Old title", description: "Old description");
        Factory.Clock.Advance(TimeSpan.FromHours(2));

        var response = await Client.PutAsJsonAsync($"/api/tickets/{created.Id}", new
        {
            title = "New title",
            description = (string?)null,
            status = "closed",
            priority = "high",
        });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var updated = await ReadBodyAsync<TicketDto>(response);
        Assert.Equal("New title", updated.Title);
        Assert.Null(updated.Description);
        Assert.Equal("closed", updated.Status);
        Assert.Equal("high", updated.Priority);
        Assert.Equal(created.CreatedAt, updated.CreatedAt);
        Assert.Equal(created.CreatedAt.AddHours(2), updated.UpdatedAt);

        var stored = await ReadBodyAsync<TicketDto>(await Client.GetAsync($"/api/tickets/{created.Id}"));
        Assert.Equal(updated, stored);
    }

    [Fact]
    public async Task Update_AnUnknownTicket_Returns404ProblemDetails()
    {
        var response = await Client.PutAsJsonAsync(
            "/api/tickets/987654",
            new { title = "Title", status = "open", priority = "low" });

        await ReadProblemAsync(response, HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Update_WithoutStatusOrPriority_Returns400AndLeavesTheTicketUnchanged()
    {
        var created = await CreateTicketAsync("Keep me", status: "in_progress", priority: "high");

        var response = await Client.PutAsJsonAsync($"/api/tickets/{created.Id}", new { title = "Changed" });

        Assert.Equal(["priority", "status"], (await ReadInvalidFieldsAsync(response)).Order());
        var stored = await ReadBodyAsync<TicketDto>(await Client.GetAsync($"/api/tickets/{created.Id}"));
        Assert.Equal(created, stored);
    }

    [Fact]
    public async Task Update_WithoutADescription_ClearsIt()
    {
        var created = await CreateTicketAsync("Has a description", description: "Remove me");

        var response = await Client.PutAsJsonAsync(
            $"/api/tickets/{created.Id}",
            new { title = created.Title, status = "open", priority = "low" });

        Assert.Null((await ReadBodyAsync<TicketDto>(response)).Description);
    }

    [Fact]
    public async Task Update_WithATitleOver120Characters_Returns400AndLeavesTheTicketUnchanged()
    {
        var created = await CreateTicketAsync("Valid title");

        var response = await Client.PutAsJsonAsync(
            $"/api/tickets/{created.Id}",
            new { title = new string('a', 121), status = "open", priority = "low" });

        Assert.Equal(["title"], await ReadInvalidFieldsAsync(response));
        var stored = await ReadBodyAsync<TicketDto>(await Client.GetAsync($"/api/tickets/{created.Id}"));
        Assert.Equal(created, stored);
    }

    [Theory]
    [InlineData("done", "low")]
    [InlineData("open", "urgent")]
    public async Task Update_WithAnUnknownStatusOrPriority_Returns400(string status, string priority)
    {
        var created = await CreateTicketAsync("Valid title");

        var response = await Client.PutAsJsonAsync($"/api/tickets/{created.Id}", new { title = "Title", status, priority });

        await ReadProblemAsync(response, HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Update_WithABlankTitle_Returns400()
    {
        var created = await CreateTicketAsync("Valid title");

        var response = await Client.PutAsJsonAsync(
            $"/api/tickets/{created.Id}",
            new { title = " ", status = "open", priority = "low" });

        Assert.Equal(["title"], await ReadInvalidFieldsAsync(response));
    }
}
