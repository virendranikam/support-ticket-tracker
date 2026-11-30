namespace TicketTracker.Domain.Tickets;

/// <summary>
/// A support ticket. Its state can only change through the constructor, <see cref="Update"/> and
/// <see cref="ChangeStatus"/>, so a ticket can never hold a blank title, an over-long title or an
/// undefined status.
/// </summary>
public sealed class Ticket
{
    public const int TitleMaxLength = 120;
    public const int DescriptionMaxLength = 4000;

    public Ticket(
        string title,
        string? description,
        TicketStatus status,
        TicketPriority priority,
        DateTimeOffset createdAt)
    {
        SetDetails(title, description, status, priority);
        CreatedAt = createdAt;
        UpdatedAt = createdAt;
    }

    // Entity Framework Core uses this constructor when it loads a ticket from the database.
    private Ticket()
    {
    }

    public int Id { get; private set; }

    public string Title { get; private set; } = string.Empty;

    public string? Description { get; private set; }

    public TicketStatus Status { get; private set; }

    public TicketPriority Priority { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public void Update(
        string title,
        string? description,
        TicketStatus status,
        TicketPriority priority,
        DateTimeOffset updatedAt)
    {
        SetDetails(title, description, status, priority);
        UpdatedAt = updatedAt;
    }

    public void ChangeStatus(TicketStatus status, DateTimeOffset updatedAt)
    {
        EnsureDefined(status);

        Status = status;
        UpdatedAt = updatedAt;
    }

    private void SetDetails(string title, string? description, TicketStatus status, TicketPriority priority)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(title);

        var trimmedTitle = title.Trim();
        if (trimmedTitle.Length > TitleMaxLength)
        {
            throw new ArgumentException($"Title must be at most {TitleMaxLength} characters.", nameof(title));
        }

        var trimmedDescription = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
        if (trimmedDescription is { Length: > DescriptionMaxLength })
        {
            throw new ArgumentException(
                $"Description must be at most {DescriptionMaxLength} characters.",
                nameof(description));
        }

        EnsureDefined(status);

        if (!Enum.IsDefined(priority))
        {
            throw new ArgumentOutOfRangeException(nameof(priority), priority, "Unknown ticket priority.");
        }

        Title = trimmedTitle;
        Description = trimmedDescription;
        Status = status;
        Priority = priority;
    }

    private static void EnsureDefined(TicketStatus status)
    {
        if (!Enum.IsDefined(status))
        {
            throw new ArgumentOutOfRangeException(nameof(status), status, "Unknown ticket status.");
        }
    }
}
