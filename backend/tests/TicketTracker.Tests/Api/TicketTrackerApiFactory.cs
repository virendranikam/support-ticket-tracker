using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Time.Testing;
using TicketTracker.Infrastructure;
using TicketTracker.Infrastructure.Persistence;

namespace TicketTracker.Tests.Api;

/// <summary>
/// Hosts the real API in memory against a real SQL Server database, so the tests exercise the
/// same SQL translation, constraints and migrations as production. Each test run creates its own
/// database through the migrations and drops it afterwards.
/// </summary>
public sealed class TicketTrackerApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    /// <summary>Set this to run the tests against a SQL Server other than LocalDB, for example in CI.</summary>
    private const string ServerConnectionStringVariable = "TICKET_TRACKER_TEST_SQL_SERVER";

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
            var dbContext = scope.ServiceProvider.GetRequiredService<TicketTrackerDbContext>();
            await dbContext.Database.EnsureDeletedAsync();
        }

        await base.DisposeAsync();
    }

    public async Task DeleteAllTicketsAsync()
    {
        await using var scope = Services.CreateAsyncScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<TicketTrackerDbContext>();
        await dbContext.Tickets.ExecuteDeleteAsync();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        // Not "Development", so the API does not migrate on startup: InitializeAsync does it explicitly.
        builder.UseEnvironment("Testing");
        builder.UseSetting(
            $"ConnectionStrings:{InfrastructureServiceCollectionExtensions.ConnectionStringName}",
            _connectionString);

        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<TimeProvider>();
            services.AddSingleton<TimeProvider>(Clock);
            services.ConfigureDbContext<TicketTrackerDbContext>(options => options.AddInterceptors(ExecutedSql));
        });
    }

    private static string BuildConnectionString()
    {
        var serverConnectionString =
            Environment.GetEnvironmentVariable(ServerConnectionStringVariable) ?? LocalDbConnectionString;

        return new SqlConnectionStringBuilder(serverConnectionString)
        {
            InitialCatalog = $"TicketTrackerTests_{Guid.NewGuid():N}",
        }.ConnectionString;
    }
}
