using System.Net;

namespace SupportTicketTracker.Tests.Api;

public sealed class DeleteTicketTests(SupportTicketTrackerApiFactory factory) : TicketApiTestBase(factory)
{
    [Fact]
    public async Task Delete_AnExistingTicket_Returns204AndRemovesIt()
    {
        var created = await CreateTicketAsync("Delete me");

        var response = await Client.DeleteAsync($"/api/tickets/{created.Id}");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var lookup = await Client.GetAsync($"/api/tickets/{created.Id}");
        Assert.Equal(HttpStatusCode.NotFound, lookup.StatusCode);
    }

    [Fact]
    public async Task Delete_AnUnknownTicket_Returns404ProblemDetails()
    {
        var response = await Client.DeleteAsync("/api/tickets/987654");

        await ReadProblemAsync(response, HttpStatusCode.NotFound);
    }
}
