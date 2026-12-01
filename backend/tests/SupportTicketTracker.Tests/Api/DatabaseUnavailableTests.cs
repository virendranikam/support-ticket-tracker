using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.SqlClient;
using SupportTicketTracker.Infrastructure.Persistence;

namespace SupportTicketTracker.Tests.Api;

public sealed class DatabaseUnavailableTests
{
    private const string UnreachableServerConnectionString =
        "Server=tcp:127.0.0.1,1;Database=Tickets;User Id=nobody;Password=unused;Connect Timeout=1;Encrypt=False";

    [Fact]
    public async Task WhenTheDatabaseDoesNotExist_TheApiReturns503()
    {
        var connectionString = new SqlConnectionStringBuilder(SupportTicketTrackerApiFactory.BuildConnectionString())
        {
            InitialCatalog = $"Missing_{Guid.NewGuid():N}",
            ConnectRetryCount = 0,
        }.ConnectionString;

        await using var factory = CreateFactory(connectionString);

        var response = await factory.CreateClient().PostAsJsonAsync("/api/tickets", new { title = "Not stored" });

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
    }

    [Theory]
    [InlineData("/api/tickets")]
    [InlineData("/api/tickets/summary")]
    public async Task WhenTheDatabaseCannotBeReached_TheApiReturns503WithoutInternalDetails(string url)
    {
        await using var factory = CreateFactory(UnreachableServerConnectionString);

        var response = await factory.CreateClient().GetAsync(url);

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);

        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Service unavailable", problem.GetProperty("title").GetString());

        var body = problem.GetRawText();
        Assert.DoesNotContain("127.0.0.1", body);
        Assert.DoesNotContain("SqlException", body);
    }

    private static WebApplicationFactory<Program> CreateFactory(string connectionString) =>
        new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.UseSetting(
                $"ConnectionStrings:{PersistenceServiceCollectionExtensions.ConnectionStringName}",
                connectionString);
        });
}
