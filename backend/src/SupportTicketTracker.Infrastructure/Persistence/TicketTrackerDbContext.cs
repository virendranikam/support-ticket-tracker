using Microsoft.EntityFrameworkCore;
using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Infrastructure.Persistence;

public sealed class SupportTicketTrackerDbContext(DbContextOptions<SupportTicketTrackerDbContext> options) : DbContext(options)
{
    public DbSet<Ticket> Tickets => Set<Ticket>();

    protected override void OnModelCreating(ModelBuilder modelBuilder) =>
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(SupportTicketTrackerDbContext).Assembly);
}
