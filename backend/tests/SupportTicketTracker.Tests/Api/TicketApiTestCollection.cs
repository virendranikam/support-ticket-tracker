namespace SupportTicketTracker.Tests.Api;

// The API tests share one database, so they run in a single collection, one at a time.
[CollectionDefinition(Name)]
public sealed class TicketApiTestCollection : ICollectionFixture<SupportTicketTrackerApiFactory>
{
    public const string Name = "API";
}
