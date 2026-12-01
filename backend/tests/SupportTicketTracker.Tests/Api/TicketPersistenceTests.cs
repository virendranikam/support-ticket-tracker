using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SupportTicketTracker.Application.Tickets;
using SupportTicketTracker.Domain.Tickets;
using SupportTicketTracker.Infrastructure.Persistence;

namespace SupportTicketTracker.Tests.Api;

public sealed class TicketPersistenceTests(SupportTicketTrackerApiFactory factory) : TicketApiTestBase(factory)
{
    [Fact]
    public async Task SavingATicketThatWasDeletedInTheMeantime_ReportsThatItIsGone()
    {
        var created = await CreateTicketAsync("Deleted while being edited");
        await using var scope = Factory.Services.CreateAsyncScope();
        var ticketRepository = scope.ServiceProvider.GetRequiredService<ITicketRepository>();
        var ticket = await ticketRepository.FindByIdAsync(created.Id, CancellationToken.None);
        Assert.NotNull(ticket);

        await Client.DeleteAsync($"/api/tickets/{created.Id}");
        ticket.ChangeStatus(TicketStatus.Closed, Factory.Clock.GetUtcNow());

        Assert.False(await ticketRepository.TrySaveChangesAsync(CancellationToken.None));
    }

    [Theory]
    [InlineData("Unknown", "Low", "CK_Tickets_Status")]
    [InlineData("Open", "Urgent", "CK_Tickets_Priority")]
    public async Task TheDatabase_RejectsAnUnknownStatusOrPriority(string status, string priority, string violatedConstraint)
    {
        await using var scope = Factory.Services.CreateAsyncScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<SupportTicketTrackerDbContext>();

        var exception = await Assert.ThrowsAsync<SqlException>(() => dbContext.Database.ExecuteSqlAsync(
            $"INSERT INTO Tickets (Title, Status, Priority, CreatedAt, UpdatedAt) VALUES ('Direct', {status}, {priority}, SYSUTCDATETIME(), SYSUTCDATETIME())"));

        Assert.Contains(violatedConstraint, exception.Message);
    }
}
