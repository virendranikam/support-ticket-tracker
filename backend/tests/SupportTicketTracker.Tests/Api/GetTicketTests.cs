using System.Net;

namespace SupportTicketTracker.Tests.Api;

public sealed class GetTicketTests(SupportTicketTrackerApiFactory factory) : TicketApiTestBase(factory)
{
    [Fact]
    public async Task Get_AnExistingTicket_ReturnsIt()
    {
        var created = await CreateTicketAsync("Monitor flickers", priority: "low", description: "Only on battery.");

        var response = await Client.GetAsync($"/api/tickets/{created.Id}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(created, await ReadBodyAsync<TicketDto>(response));
    }

    [Fact]
    public async Task Get_AnUnknownTicket_Returns404ProblemDetails()
    {
        var response = await Client.GetAsync("/api/tickets/987654");

        var problem = await ReadProblemAsync(response, HttpStatusCode.NotFound);
        Assert.Equal("Ticket not found", problem.GetProperty("title").GetString());
        Assert.Equal("No ticket with id 987654 exists.", problem.GetProperty("detail").GetString());
    }

    [Fact]
    public async Task AnUnsupportedMethod_Returns405ProblemDetails()
    {
        var response = await Client.PatchAsync("/api/tickets/1", content: null);

        await ReadProblemAsync(response, HttpStatusCode.MethodNotAllowed);
    }

    [Fact]
    public async Task Get_WithANonNumericId_Returns404ProblemDetails()
    {
        var response = await Client.GetAsync("/api/tickets/not-a-number");

        await ReadProblemAsync(response, HttpStatusCode.NotFound);
    }
}
