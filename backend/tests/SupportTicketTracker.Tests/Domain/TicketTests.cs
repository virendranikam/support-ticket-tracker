using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Tests.Domain;

public sealed class TicketTests
{
    private static readonly DateTimeOffset CreatedAt = new(2026, 1, 15, 9, 0, 0, TimeSpan.Zero);

    [Fact]
    public void NewTicket_TrimsItsTextAndStartsWithEqualTimestamps()
    {
        var ticket = new Ticket("  Printer offline  ", "  Paper jam  ", TicketStatus.Open, TicketPriority.High, CreatedAt);

        Assert.Equal("Printer offline", ticket.Title);
        Assert.Equal("Paper jam", ticket.Description);
        Assert.Equal(CreatedAt, ticket.CreatedAt);
        Assert.Equal(CreatedAt, ticket.UpdatedAt);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void NewTicket_WithABlankDescription_HasNoDescription(string? description)
    {
        var ticket = new Ticket("Title", description, TicketStatus.Open, TicketPriority.Low, CreatedAt);

        Assert.Null(ticket.Description);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void NewTicket_WithABlankTitle_IsRejected(string title)
    {
        Assert.Throws<ArgumentException>(
            () => new Ticket(title, null, TicketStatus.Open, TicketPriority.Low, CreatedAt));
    }

    [Fact]
    public void NewTicket_WithATitleOverTheMaximumLength_IsRejected()
    {
        var title = new string('a', Ticket.TitleMaxLength + 1);

        Assert.Throws<ArgumentException>(
            () => new Ticket(title, null, TicketStatus.Open, TicketPriority.Low, CreatedAt));
    }

    [Fact]
    public void NewTicket_WithADescriptionOverTheMaximumLength_IsRejected()
    {
        var description = new string('a', Ticket.DescriptionMaxLength + 1);

        Assert.Throws<ArgumentException>(
            () => new Ticket("Title", description, TicketStatus.Open, TicketPriority.Low, CreatedAt));
    }

    [Fact]
    public void NewTicket_WithAnUndefinedPriority_IsRejected()
    {
        var exception = Assert.Throws<ArgumentOutOfRangeException>(
            () => new Ticket("Title", null, TicketStatus.Open, (TicketPriority)42, CreatedAt));

        Assert.Equal("priority", exception.ParamName);
    }

    [Fact]
    public void NewTicket_WithAnUndefinedStatus_IsRejected()
    {
        Assert.Throws<ArgumentOutOfRangeException>(
            () => new Ticket("Title", null, (TicketStatus)42, TicketPriority.Low, CreatedAt));
    }

    [Fact]
    public void ChangeStatus_ChangesTheStatusAndUpdatedAtAndNothingElse()
    {
        var ticket = new Ticket("Title", "Description", TicketStatus.Open, TicketPriority.High, CreatedAt);
        var updatedAt = CreatedAt.AddHours(1);

        ticket.ChangeStatus(TicketStatus.InProgress, updatedAt);

        Assert.Equal(TicketStatus.InProgress, ticket.Status);
        Assert.Equal(updatedAt, ticket.UpdatedAt);
        Assert.Equal("Title", ticket.Title);
        Assert.Equal("Description", ticket.Description);
        Assert.Equal(TicketPriority.High, ticket.Priority);
        Assert.Equal(CreatedAt, ticket.CreatedAt);
    }

    [Fact]
    public void ChangeStatus_ToAnUndefinedStatus_IsRejected()
    {
        var ticket = new Ticket("Title", null, TicketStatus.Open, TicketPriority.Low, CreatedAt);

        Assert.Throws<ArgumentOutOfRangeException>(() => ticket.ChangeStatus((TicketStatus)42, CreatedAt));
    }

    [Fact]
    public void Update_ChangesTheDetailsAndUpdatedAtButNotCreatedAt()
    {
        var ticket = new Ticket("Old", "Old description", TicketStatus.Open, TicketPriority.Low, CreatedAt);
        var updatedAt = CreatedAt.AddDays(1);

        ticket.Update("New", null, TicketStatus.Closed, TicketPriority.High, updatedAt);

        Assert.Equal("New", ticket.Title);
        Assert.Null(ticket.Description);
        Assert.Equal(TicketStatus.Closed, ticket.Status);
        Assert.Equal(TicketPriority.High, ticket.Priority);
        Assert.Equal(CreatedAt, ticket.CreatedAt);
        Assert.Equal(updatedAt, ticket.UpdatedAt);
    }
}
