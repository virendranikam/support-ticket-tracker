using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SupportTicketTracker.Infrastructure.Persistence;

namespace SupportTicketTracker.Infrastructure;

public static class DatabaseMigrationExtensions
{
    public static async Task MigrateDatabaseAsync(this IServiceProvider services, CancellationToken cancellationToken = default)
    {
        await using var scope = services.CreateAsyncScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<SupportTicketTrackerDbContext>();
        await dbContext.Database.MigrateAsync(cancellationToken);
    }
}
