using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using SupportTicketTracker.Application.Tickets;
using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Tests.Api;

public sealed class UnexpectedErrorTests
{
    private const string InternalDetail = "internal detail that must not reach the client";

    [Fact]
    public async Task AnUnexpectedError_Returns500WithoutInternalDetails()
    {
        await using var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.ConfigureTestServices(services => services.AddScoped<ITicketRepository, FailingTicketRepository>());
        });

        var response = await factory.CreateClient().GetAsync("/api/tickets/1");

        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);

        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(500, problem.GetProperty("status").GetInt32());
        Assert.DoesNotContain(InternalDetail, problem.GetRawText());
    }

    private sealed class FailingTicketRepository : ITicketRepository
    {
        public Task CreateAsync(Ticket ticket, CancellationToken cancellationToken) => throw Failure();

        public Task<Ticket?> FindByIdAsync(int ticketId, CancellationToken cancellationToken) => throw Failure();

        public Task<TicketListResult> ListAsync(TicketListCriteria criteria, CancellationToken cancellationToken) =>
            throw Failure();

        public Task<IReadOnlyList<TicketStatusPriorityCount>> CountByStatusAndPriorityAsync(
            CancellationToken cancellationToken) => throw Failure();

        public Task<bool> TrySaveChangesAsync(CancellationToken cancellationToken) => throw Failure();

        public Task<bool> TryDeleteAsync(int ticketId, CancellationToken cancellationToken) => throw Failure();

        private static InvalidOperationException Failure() => new(InternalDetail);
    }
}
