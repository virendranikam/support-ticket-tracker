using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using SupportTicketTracker.Infrastructure.Persistence;

namespace SupportTicketTracker.Tests.Api;

public sealed class DatabaseUnavailableTests
{
    private const string UnreachableServer =
        "Server=tcp:127.0.0.1,1;Database=Tickets;User Id=nobody;Password=unused;Connect Timeout=1;Encrypt=False";

    [Theory]
    [InlineData("/api/tickets")]
    [InlineData("/api/tickets/summary")]
    public async Task WhenTheDatabaseCannotBeReached_TheApiReturns503WithoutInternalDetails(string url)
    {
        await using var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.UseSetting(
                $"ConnectionStrings:{PersistenceServiceCollectionExtensions.ConnectionStringName}",
                UnreachableServer);
        });

        var response = await factory.CreateClient().GetAsync(url);

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);

        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Service unavailable", problem.GetProperty("title").GetString());

        var body = problem.GetRawText();
        Assert.DoesNotContain("127.0.0.1", body);
        Assert.DoesNotContain("SqlException", body);
    }
}
