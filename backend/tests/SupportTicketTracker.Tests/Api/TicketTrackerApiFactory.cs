using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Time.Testing;
using SupportTicketTracker.Infrastructure;
using SupportTicketTracker.Infrastructure.Persistence;

namespace SupportTicketTracker.Tests.Api;

public sealed class SupportTicketTrackerApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private const string ServerConnectionStringVariable = "SUPPORT_TICKET_TRACKER_TEST_SQL_SERVER";

    private const string LocalDbConnectionString = @"Server=(localdb)\MSSQLLocalDB;Trusted_Connection=True;";

    private readonly string _connectionString = BuildConnectionString();

    public FakeTimeProvider Clock { get; } = new(new DateTimeOffset(2026, 1, 15, 9, 0, 0, TimeSpan.Zero));

    public ExecutedSqlRecorder ExecutedSql { get; } = new();

    public async Task InitializeAsync()
    {
        await Services.MigrateDatabaseAsync();
    }

    async Task IAsyncLifetime.DisposeAsync()
    {
        await using (var scope = Services.CreateAsyncScope())
        {
            var dbContext = scope.ServiceProvider.GetRequiredService<SupportTicketTrackerDbContext>();
            await dbContext.Database.EnsureDeletedAsync();
        }

        await base.DisposeAsync();
    }

    public async Task DeleteAllTicketsAsync()
    {
        await using var scope = Services.CreateAsyncScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<SupportTicketTrackerDbContext>();
        await dbContext.Tickets.ExecuteDeleteAsync();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        // Development would apply migrations at startup. InitializeAsync does that here.
        builder.UseEnvironment("Testing");
        builder.UseSetting(
            $"ConnectionStrings:{InfrastructureServiceCollectionExtensions.ConnectionStringName}",
            _connectionString);

        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<TimeProvider>();
            services.AddSingleton<TimeProvider>(Clock);
            services.ConfigureDbContext<SupportTicketTrackerDbContext>(options => options.AddInterceptors(ExecutedSql));
        });
    }

    private static string BuildConnectionString()
    {
        var serverConnectionString =
            Environment.GetEnvironmentVariable(ServerConnectionStringVariable) ?? LocalDbConnectionString;

        return new SqlConnectionStringBuilder(serverConnectionString)
        {
            InitialCatalog = $"SupportTicketTrackerTests_{Guid.NewGuid():N}",
        }.ConnectionString;
    }
}
