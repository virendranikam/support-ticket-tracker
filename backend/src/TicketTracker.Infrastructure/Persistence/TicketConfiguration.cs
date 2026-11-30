using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TicketTracker.Domain.Tickets;

namespace TicketTracker.Infrastructure.Persistence;

internal sealed class TicketConfiguration : IEntityTypeConfiguration<Ticket>
{
    private const int EnumNameMaxLength = 20;

    public void Configure(EntityTypeBuilder<Ticket> builder)
    {
        builder.ToTable("Tickets", table =>
        {
            // The database rejects unknown values even if a row is written outside this application.
            table.HasCheckConstraint("CK_Tickets_Status", $"[Status] IN ({QuotedNames<TicketStatus>()})");
            table.HasCheckConstraint("CK_Tickets_Priority", $"[Priority] IN ({QuotedNames<TicketPriority>()})");
        });

        builder.HasKey(ticket => ticket.Id);

        builder.Property(ticket => ticket.Title).HasMaxLength(Ticket.TitleMaxLength);
        builder.Property(ticket => ticket.Description).HasMaxLength(Ticket.DescriptionMaxLength);

        // Enums are stored by name: the data stays readable and reordering enum members cannot corrupt it.
        builder.Property(ticket => ticket.Status)
            .HasConversion<string>()
            .HasMaxLength(EnumNameMaxLength)
            .IsUnicode(false);
        builder.Property(ticket => ticket.Priority)
            .HasConversion<string>()
            .HasMaxLength(EnumNameMaxLength)
            .IsUnicode(false);

        // Lets the summary's GROUP BY read this narrow index instead of the whole table,
        // and supports the list's status filter.
        builder.HasIndex(ticket => new { ticket.Status, ticket.Priority });

        // Supports the list's newest-first ordering.
        builder.HasIndex(ticket => ticket.CreatedAt);
    }

    private static string QuotedNames<TEnum>()
        where TEnum : struct, Enum =>
        string.Join(", ", Enum.GetNames<TEnum>().Select(name => $"'{name}'"));
}
