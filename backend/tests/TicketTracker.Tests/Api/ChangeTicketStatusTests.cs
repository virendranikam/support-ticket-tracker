using System.Net;
using System.Net.Http.Json;

namespace TicketTracker.Tests.Api;

public sealed class ChangeTicketStatusTests(TicketTrackerApiFactory factory) : ApiTestBase(factory)
{
    [Fact]
    public async Task ChangeStatus_ChangesOnlyTheStatusAndAdvancesUpdatedAt()
    {
        var created = await CreateTicketAsync("VPN keeps dropping", priority: "high", description: "Since Friday");
        Factory.Clock.Advance(TimeSpan.FromMinutes(30));

        var response = await PatchStatusAsync(created.Id, new { status = "in_progress" });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var updated = await ReadAsync<TicketDto>(response);
        Assert.Equal(
            created with { Status = "in_progress", UpdatedAt = created.CreatedAt.AddMinutes(30) },
            updated);

        var stored = await ReadAsync<TicketDto>(await Client.GetAsync($"/api/tickets/{created.Id}"));
        Assert.Equal(updated, stored);
    }

    [Fact]
    public async Task ChangeStatus_WritesOnlyTheStatusAndTimestampToTheDatabase()
    {
        var created = await CreateTicketAsync("Printer is offline");
        Factory.ExecutedSql.Clear();

        await PatchStatusAsync(created.Id, new { status = "closed" });

        // The UPDATE must not write the title, description or priority, so a status change can
        // never overwrite an edit someone else made to those fields in the meantime.
        var update = Assert.Single(Factory.ExecutedSql.Commands, sql => sql.Contains("UPDATE"));
        Assert.Contains("[Status]", update);
        Assert.DoesNotContain("[Title]", update);
        Assert.DoesNotContain("[Description]", update);
        Assert.DoesNotContain("[Priority]", update);
    }

    [Fact]
    public async Task ChangeStatus_OfAnUnknownTicket_Returns404ProblemDetails()
    {
        var response = await PatchStatusAsync(987654, new { status = "closed" });

        await ReadProblemAsync(response, HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task ChangeStatus_WithoutAStatus_Returns400()
    {
        var created = await CreateTicketAsync("Keep me open");

        var response = await PatchStatusAsync(created.Id, new { });

        Assert.Equal(["status"], await ReadInvalidFieldsAsync(response));
    }

    [Fact]
    public async Task ChangeStatus_WithAnUnknownStatus_Returns400AndLeavesTheTicketUnchanged()
    {
        var created = await CreateTicketAsync("Keep me open");

        var response = await PatchStatusAsync(created.Id, new { status = "done" });

        await ReadProblemAsync(response, HttpStatusCode.BadRequest);
        var stored = await ReadAsync<TicketDto>(await Client.GetAsync($"/api/tickets/{created.Id}"));
        Assert.Equal(created, stored);
    }

    private Task<HttpResponseMessage> PatchStatusAsync(int id, object body) =>
        Client.PatchAsJsonAsync($"/api/tickets/{id}/status", body);
}
