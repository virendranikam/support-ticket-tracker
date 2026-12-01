using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Infrastructure.Persistence;

internal sealed class TicketConfiguration : IEntityTypeConfiguration<Ticket>
{
    private const int EnumNameMaxLength = 20;

    public void Configure(EntityTypeBuilder<Ticket> builder)
    {
        builder.ToTable("Tickets", table =>
        {
            table.HasCheckConstraint("CK_Tickets_Status", $"[Status] IN ({QuotedNames<TicketStatus>()})");
            table.HasCheckConstraint("CK_Tickets_Priority", $"[Priority] IN ({QuotedNames<TicketPriority>()})");
        });

        builder.HasKey(ticket => ticket.Id);

        builder.Property(ticket => ticket.Title).HasMaxLength(Ticket.TitleMaxLength);
        builder.Property(ticket => ticket.Description).HasMaxLength(Ticket.DescriptionMaxLength);

        // Stored by name so that reordering the enums cannot change existing rows.
        builder.Property(ticket => ticket.Status)
            .HasConversion<string>()
            .HasMaxLength(EnumNameMaxLength)
            .IsUnicode(false);
        builder.Property(ticket => ticket.Priority)
            .HasConversion<string>()
            .HasMaxLength(EnumNameMaxLength)
            .IsUnicode(false);

        builder.HasIndex(ticket => new { ticket.Status, ticket.Priority });
        builder.HasIndex(ticket => ticket.CreatedAt);
    }

    private static string QuotedNames<TEnum>()
        where TEnum : struct, Enum =>
        string.Join(", ", Enum.GetNames<TEnum>().Select(name => $"'{name}'"));
}
