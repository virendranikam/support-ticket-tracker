using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace SupportTicketTracker.Tests.Api;

[Collection(TicketApiTestCollection.Name)]
public abstract class TicketApiTestBase(SupportTicketTrackerApiFactory factory) : IAsyncLifetime
{
    private static readonly JsonSerializerOptions TicketApiJson = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,
    };

    protected SupportTicketTrackerApiFactory Factory { get; } = factory;

    protected HttpClient Client { get; } = factory.CreateClient();

    public Task InitializeAsync() => Factory.DeleteAllTicketsAsync();

    public Task DisposeAsync() => Task.CompletedTask;

    protected async Task<TicketDto> CreateTicketAsync(
        string title,
        string status = "open",
        string priority = "medium",
        string? description = null)
    {
        var response = await Client.PostAsJsonAsync("/api/tickets", new { title, description, status, priority });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await ReadBodyAsync<TicketDto>(response);
    }

    protected static async Task<T> ReadBodyAsync<T>(HttpResponseMessage response)
    {
        var body = await response.Content.ReadFromJsonAsync<T>(TicketApiJson);
        return body ?? throw new InvalidOperationException("The response body was empty.");
    }

    protected static async Task<JsonElement> ReadProblemAsync(HttpResponseMessage response, HttpStatusCode expectedStatus)
    {
        Assert.Equal(expectedStatus, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);

        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal((int)expectedStatus, problem.GetProperty("status").GetInt32());
        return problem;
    }

    protected static async Task<IReadOnlyList<string>> ReadInvalidFieldsAsync(HttpResponseMessage response)
    {
        var problem = await ReadProblemAsync(response, HttpStatusCode.BadRequest);
        return problem.GetProperty("errors").EnumerateObject().Select(error => error.Name).ToList();
    }
}
