using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using TicketTracker.Infrastructure.Persistence;

namespace TicketTracker.Infrastructure;

public static class DatabaseMigrationExtensions
{
    public static async Task MigrateDatabaseAsync(this IServiceProvider services, CancellationToken cancellationToken = default)
    {
        await using var scope = services.CreateAsyncScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<TicketTrackerDbContext>();
        await dbContext.Database.MigrateAsync(cancellationToken);
    }
}
