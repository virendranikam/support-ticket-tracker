using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;

namespace SupportTicketTracker.Tests.Api;

public sealed class CreateTicketTests(SupportTicketTrackerApiFactory factory) : TicketApiTestBase(factory)
{
    [Fact]
    public async Task Create_WithOnlyATitle_Returns201WithDefaultsAndALocation()
    {
        var response = await Client.PostAsJsonAsync("/api/tickets", new { title = "  Printer is offline  " });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = await ReadBodyAsync<TicketDto>(response);
        Assert.Equal("Printer is offline", created.Title);
        Assert.Null(created.Description);
        Assert.Equal("open", created.Status);
        Assert.Equal("medium", created.Priority);
        Assert.Equal(Factory.Clock.GetUtcNow(), created.CreatedAt);
        Assert.Equal(created.CreatedAt, created.UpdatedAt);

        Assert.NotNull(response.Headers.Location);
        var stored = await ReadBodyAsync<TicketDto>(await Client.GetAsync(response.Headers.Location));
        Assert.Equal(created, stored);
    }

    [Fact]
    public async Task Create_WithAllFields_StoresThem()
    {
        var response = await Client.PostAsJsonAsync("/api/tickets", new
        {
            title = "VPN drops every 10 minutes",
            description = "Started after the router update.",
            status = "in_progress",
            priority = "high",
        });

        var created = await ReadBodyAsync<TicketDto>(response);
        Assert.Equal("VPN drops every 10 minutes", created.Title);
        Assert.Equal("Started after the router update.", created.Description);
        Assert.Equal("in_progress", created.Status);
        Assert.Equal("high", created.Priority);
    }

    [Fact]
    public async Task Create_ReturnsExactlyTheFieldsOfTheDataModelInSnakeCase()
    {
        var response = await Client.PostAsJsonAsync("/api/tickets", new { title = "Contract check" });

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var fieldNames = body.EnumerateObject().Select(field => field.Name);
        Assert.Equal(
            ["id", "title", "description", "status", "priority", "created_at", "updated_at"],
            fieldNames);
    }

    [Fact]
    public async Task Create_WithATitleOfExactly120Characters_Succeeds()
    {
        var response = await Client.PostAsJsonAsync("/api/tickets", new { title = new string('a', 120) });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Fact]
    public async Task Create_MeasuresTheTitleWithoutSurroundingSpaces()
    {
        var title = new string('a', 120);

        var response = await Client.PostAsJsonAsync("/api/tickets", new { title = $"   {title}   " });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal(title, (await ReadBodyAsync<TicketDto>(response)).Title);
    }

    [Fact]
    public async Task Create_WithADescriptionOver4000Characters_Returns400NamingTheDescription()
    {
        var response = await Client.PostAsJsonAsync(
            "/api/tickets",
            new { title = "Long description", description = new string('a', 4001) });

        Assert.Equal(["description"], await ReadInvalidFieldsAsync(response));
    }

    [Fact]
    public async Task Create_WithABlankDescription_StoresNoDescription()
    {
        var ticket = await CreateTicketAsync("Blank description", description: "   ");

        Assert.Null(ticket.Description);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public async Task Create_WithoutATitle_Returns400NamingTheTitle(string? title)
    {
        var response = await Client.PostAsJsonAsync("/api/tickets", new { title, priority = "low" });

        Assert.Equal(["title"], await ReadInvalidFieldsAsync(response));
    }

    [Fact]
    public async Task Create_WithATitleOver120Characters_Returns400AndStoresNothing()
    {
        var response = await Client.PostAsJsonAsync("/api/tickets", new { title = new string('a', 121) });

        Assert.Equal(["title"], await ReadInvalidFieldsAsync(response));
        var tickets = await ReadBodyAsync<TicketListDto>(await Client.GetAsync("/api/tickets"));
        Assert.Equal(0, tickets.TotalCount);
    }

    [Theory]
    [InlineData("""{"title":"Bad status","status":"done"}""", "$.status", "open, in_progress, closed")]
    [InlineData("""{"title":"Numeric status","status":1}""", "$.status", "open, in_progress, closed")]
    [InlineData("""{"title":"Bad priority","priority":"urgent"}""", "$.priority", "low, medium, high")]
    public async Task Create_WithAnUnknownStatusOrPriority_Returns400ListingTheAllowedValues(
        string json,
        string expectedField,
        string expectedAllowedValues)
    {
        var response = await Client.PostAsync("/api/tickets", JsonBody(json));

        var problem = await ReadProblemAsync(response, HttpStatusCode.BadRequest);
        var error = Assert.Single(problem.GetProperty("errors").EnumerateObject());
        Assert.Equal(expectedField, error.Name);
        Assert.Contains(expectedAllowedValues, error.Value[0].GetString());
    }

    [Fact]
    public async Task Create_WithAWrongJsonType_Returns400WithoutNamingDotNetTypes()
    {
        var response = await Client.PostAsync("/api/tickets", JsonBody("""{"title":5}"""));

        var problem = await ReadProblemAsync(response, HttpStatusCode.BadRequest);
        var error = Assert.Single(problem.GetProperty("errors").EnumerateObject());
        Assert.Equal("$.title", error.Name);
        Assert.Equal("The value has the wrong type.", error.Value[0].GetString());
    }

    [Fact]
    public async Task Create_WithAnUnsupportedContentType_Returns415ProblemDetails()
    {
        var response = await Client.PostAsync("/api/tickets", new StringContent("title=Plain text"));

        await ReadProblemAsync(response, HttpStatusCode.UnsupportedMediaType);
    }

    [Fact]
    public async Task Create_WithMalformedJson_Returns400()
    {
        var response = await Client.PostAsync("/api/tickets", JsonBody("""{"title":"""));

        await ReadProblemAsync(response, HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Create_WithoutABody_Returns400WithOneClearError()
    {
        var response = await Client.PostAsync("/api/tickets", JsonBody(string.Empty));

        var problem = await ReadProblemAsync(response, HttpStatusCode.BadRequest);
        var error = Assert.Single(problem.GetProperty("errors").EnumerateObject());
        Assert.Equal("A non-empty request body is required.", error.Value[0].GetString());
    }

    private static StringContent JsonBody(string json) => new(json, Encoding.UTF8, "application/json");
}
