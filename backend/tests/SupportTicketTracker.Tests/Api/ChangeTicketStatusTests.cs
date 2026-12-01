using System.Net;
using System.Net.Http.Json;

namespace SupportTicketTracker.Tests.Api;

public sealed class ChangeTicketStatusTests(SupportTicketTrackerApiFactory factory) : TicketApiTestBase(factory)
{
    [Fact]
    public async Task ChangeStatus_ChangesOnlyTheStatusAndAdvancesUpdatedAt()
    {
        var created = await CreateTicketAsync("VPN keeps dropping", priority: "high", description: "Since Friday");
        Factory.Clock.Advance(TimeSpan.FromMinutes(30));

        var response = await ChangeStatusAsync(created.Id, new { status = "in_progress" });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var updated = await ReadBodyAsync<TicketDto>(response);
        Assert.Equal(
            created with { Status = "in_progress", UpdatedAt = created.CreatedAt.AddMinutes(30) },
            updated);

        var stored = await ReadBodyAsync<TicketDto>(await Client.GetAsync($"/api/tickets/{created.Id}"));
        Assert.Equal(updated, stored);
    }

    [Fact]
    public async Task ChangeStatus_WritesOnlyTheStatusAndTimestampToTheDatabase()
    {
        var created = await CreateTicketAsync("Printer is offline");
        Factory.ExecutedSql.Clear();

        await ChangeStatusAsync(created.Id, new { status = "closed" });

        var update = Assert.Single(Factory.ExecutedSql.Commands, sql => sql.Contains("UPDATE"));
        Assert.Contains("[Status]", update);
        Assert.DoesNotContain("[Title]", update);
        Assert.DoesNotContain("[Description]", update);
        Assert.DoesNotContain("[Priority]", update);
    }

    [Fact]
    public async Task ChangeStatus_OfAnUnknownTicket_Returns404ProblemDetails()
    {
        var response = await ChangeStatusAsync(987654, new { status = "closed" });

        await ReadProblemAsync(response, HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task ChangeStatus_WithoutAStatus_Returns400()
    {
        var created = await CreateTicketAsync("Keep me open");

        var response = await ChangeStatusAsync(created.Id, new { });

        Assert.Equal(["status"], await ReadInvalidFieldsAsync(response));
    }

    [Fact]
    public async Task ChangeStatus_WithAnUnknownStatus_Returns400AndLeavesTheTicketUnchanged()
    {
        var created = await CreateTicketAsync("Keep me open");

        var response = await ChangeStatusAsync(created.Id, new { status = "done" });

        await ReadProblemAsync(response, HttpStatusCode.BadRequest);
        var stored = await ReadBodyAsync<TicketDto>(await Client.GetAsync($"/api/tickets/{created.Id}"));
        Assert.Equal(created, stored);
    }

    private Task<HttpResponseMessage> ChangeStatusAsync(int id, object body) =>
        Client.PatchAsJsonAsync($"/api/tickets/{id}/status", body);
}
