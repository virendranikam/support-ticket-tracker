using Microsoft.EntityFrameworkCore;
using TicketTracker.Domain.Tickets;

namespace TicketTracker.Infrastructure.Persistence;

public sealed class TicketTrackerDbContext(DbContextOptions<TicketTrackerDbContext> options) : DbContext(options)
{
    public DbSet<Ticket> Tickets => Set<Ticket>();

    protected override void OnModelCreating(ModelBuilder modelBuilder) =>
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(TicketTrackerDbContext).Assembly);
}
