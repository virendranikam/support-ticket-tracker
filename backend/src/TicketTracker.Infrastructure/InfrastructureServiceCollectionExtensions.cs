using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using TicketTracker.Application.Tickets;
using TicketTracker.Infrastructure.Persistence;

namespace TicketTracker.Infrastructure;

public static class InfrastructureServiceCollectionExtensions
{
    public const string ConnectionStringName = "TicketTracker";

    public static IServiceCollection AddInfrastructure(this IServiceCollection services)
    {
        services.AddDbContext<TicketTrackerDbContext>((serviceProvider, options) =>
        {
            var connectionString = serviceProvider
                .GetRequiredService<IConfiguration>()
                .GetConnectionString(ConnectionStringName)
                ?? throw new InvalidOperationException(
                    $"Connection string '{ConnectionStringName}' is not configured.");

            // Retries transient faults, which are routine on cloud databases such as Azure SQL.
            options.UseSqlServer(connectionString, sqlServer => sqlServer.EnableRetryOnFailure());
        });

        services.AddScoped<ITicketRepository, TicketRepository>();

        return services;
    }
}
