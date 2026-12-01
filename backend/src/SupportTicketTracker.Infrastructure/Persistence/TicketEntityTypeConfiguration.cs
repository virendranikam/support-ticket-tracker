using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Infrastructure.Persistence;

internal sealed class TicketEntityTypeConfiguration : IEntityTypeConfiguration<Ticket>
{
    private const int EnumColumnMaxLength = 20;

    public void Configure(EntityTypeBuilder<Ticket> builder)
    {
        builder.ToTable("Tickets", table =>
        {
            table.HasCheckConstraint("CK_Tickets_Status", $"[Status] IN ({SqlNameList<TicketStatus>()})");
            table.HasCheckConstraint("CK_Tickets_Priority", $"[Priority] IN ({SqlNameList<TicketPriority>()})");
        });

        builder.HasKey(ticket => ticket.Id);

        builder.Property(ticket => ticket.Title).HasMaxLength(Ticket.TitleMaxLength);
        builder.Property(ticket => ticket.Description).HasMaxLength(Ticket.DescriptionMaxLength);

        // Stored by name so that reordering the enums cannot change existing rows.
        builder.Property(ticket => ticket.Status)
            .HasConversion<string>()
            .HasMaxLength(EnumColumnMaxLength)
            .IsUnicode(false);
        builder.Property(ticket => ticket.Priority)
            .HasConversion<string>()
            .HasMaxLength(EnumColumnMaxLength)
            .IsUnicode(false);

        builder.HasIndex(ticket => new { ticket.Status, ticket.Priority });
        builder.HasIndex(ticket => new { ticket.Status, ticket.CreatedAt });
        builder.HasIndex(ticket => ticket.CreatedAt);
    }

    private static string SqlNameList<TEnum>()
        where TEnum : struct, Enum =>
        string.Join(", ", Enum.GetNames<TEnum>().Select(name => $"'{name}'"));
}
