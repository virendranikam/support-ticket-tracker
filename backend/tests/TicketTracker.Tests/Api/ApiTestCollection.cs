namespace TicketTracker.Tests.Api;

/// <summary>
/// All API tests share one host and one database, and xUnit runs the tests of a collection one
/// at a time, so tests cannot see each other's tickets.
/// </summary>
[CollectionDefinition(Name)]
public sealed class ApiTestCollection : ICollectionFixture<TicketTrackerApiFactory>
{
    public const string Name = "API";
}
