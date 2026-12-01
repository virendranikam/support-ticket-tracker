using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using SupportTicketTracker.Application.Tickets;

namespace SupportTicketTracker.Infrastructure.Persistence;

public static class PersistenceServiceCollectionExtensions
{
    public const string ConnectionStringName = "SupportTicketTracker";

    private const int MaxRetryCount = 3;

    private static readonly TimeSpan MaxRetryDelay = TimeSpan.FromSeconds(2);

    public static IServiceCollection AddPersistence(this IServiceCollection services)
    {
        services.AddDbContext<SupportTicketTrackerDbContext>((serviceProvider, options) =>
        {
            var connectionString = serviceProvider
                .GetRequiredService<IConfiguration>()
                .GetConnectionString(ConnectionStringName)
                ?? throw new InvalidOperationException(
                    $"Connection string '{ConnectionStringName}' is not configured.");

            options.UseSqlServer(
                connectionString,
                sqlServer => sqlServer.EnableRetryOnFailure(MaxRetryCount, MaxRetryDelay, errorNumbersToAdd: null));
        });

        services.AddScoped<ITicketRepository, TicketRepository>();

        return services;
    }
}
