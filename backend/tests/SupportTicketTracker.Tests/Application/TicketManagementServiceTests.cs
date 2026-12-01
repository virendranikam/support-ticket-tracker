using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Time.Testing;
using SupportTicketTracker.Application.Tickets;
using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Tests.Application;

public sealed class TicketManagementServiceTests
{
    private static readonly DateTimeOffset Now = new(2026, 1, 15, 9, 0, 0, TimeSpan.Zero);

    private readonly InMemoryTicketRepository _ticketRepository = new();
    private readonly TicketManagementService _ticketManagementService;

    public TicketManagementServiceTests()
    {
        _ticketManagementService = new TicketManagementService(
            _ticketRepository,
            new FakeTimeProvider(Now),
            NullLogger<TicketManagementService>.Instance);
    }

    [Fact]
    public async Task CreateTicket_WithoutStatusAndPriority_UsesTheDefaults()
    {
        var ticket = await _ticketManagementService.CreateTicketAsync(
            new CreateTicketRequest { Title = "  Printer is offline  " },
            CancellationToken.None);

        Assert.Equal("Printer is offline", ticket.Title);
        Assert.Equal(TicketStatus.Open, ticket.Status);
        Assert.Equal(TicketPriority.Medium, ticket.Priority);
        Assert.Equal(Now, ticket.CreatedAt);
    }

    [Fact]
    public async Task UpdateTicket_ThatIsDeletedWhileBeingSaved_ReturnsNothing()
    {
        _ticketRepository.Tickets.Add(new Ticket("Title", null, TicketStatus.Open, TicketPriority.Low, Now));
        _ticketRepository.TicketsDisappearBeforeSaving = true;

        var ticket = await _ticketManagementService.ChangeTicketStatusAsync(
            ticketId: 0,
            new ChangeTicketStatusRequest { Status = TicketStatus.Closed },
            CancellationToken.None);

        Assert.Null(ticket);
    }

    [Fact]
    public async Task GetTicketSummary_ListsEveryStatusAndPriorityIncludingThoseWithoutTickets()
    {
        _ticketRepository.Tickets.Add(new Ticket("A", null, TicketStatus.Open, TicketPriority.High, Now));
        _ticketRepository.Tickets.Add(new Ticket("B", null, TicketStatus.Open, TicketPriority.Low, Now));

        var summary = await _ticketManagementService.GetTicketSummaryAsync(CancellationToken.None);

        Assert.Equal(2, summary.Total);
        Assert.Equal(
            [new(TicketStatus.Open, 2), new(TicketStatus.InProgress, 0), new(TicketStatus.Closed, 0)],
            summary.ByStatus);
        Assert.Equal(
            [new(TicketPriority.Low, 1), new(TicketPriority.Medium, 0), new(TicketPriority.High, 1)],
            summary.ByPriority);
    }

    private sealed class InMemoryTicketRepository : ITicketRepository
    {
        public List<Ticket> Tickets { get; } = [];

        public bool TicketsDisappearBeforeSaving { get; set; }

        public Task CreateAsync(Ticket ticket, CancellationToken cancellationToken)
        {
            Tickets.Add(ticket);
            return Task.CompletedTask;
        }

        public Task<Ticket?> FindByIdAsync(int ticketId, CancellationToken cancellationToken) =>
            Task.FromResult(Tickets.Find(ticket => ticket.Id == ticketId));

        public Task<TicketListResult> ListAsync(TicketListCriteria criteria, CancellationToken cancellationToken) =>
            Task.FromResult(new TicketListResult(Tickets, Tickets.Count));

        public Task<IReadOnlyList<TicketStatusPriorityCount>> CountByStatusAndPriorityAsync(
            CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<TicketStatusPriorityCount>>(Tickets
                .GroupBy(ticket => (ticket.Status, ticket.Priority))
                .Select(ticketGroup => new TicketStatusPriorityCount(
                    ticketGroup.Key.Status,
                    ticketGroup.Key.Priority,
                    ticketGroup.Count()))
                .ToList());

        public Task<bool> TrySaveChangesAsync(CancellationToken cancellationToken) =>
            Task.FromResult(!TicketsDisappearBeforeSaving);

        public Task<bool> TryDeleteAsync(int ticketId, CancellationToken cancellationToken) =>
            Task.FromResult(Tickets.RemoveAll(ticket => ticket.Id == ticketId) > 0);
    }
}
