using Microsoft.AspNetCore.Http;
using SupportTicketTracker.Api.ErrorHandling;

namespace SupportTicketTracker.Tests.Api;

public sealed class ClientDisconnectedExceptionHandlerTests
{
    private readonly ClientDisconnectedExceptionHandler _handler = new();

    [Fact]
    public async Task AnErrorAfterTheClientDisconnected_IsHandled()
    {
        var httpContext = new DefaultHttpContext { RequestAborted = new CancellationToken(canceled: true) };

        var handled = await _handler.TryHandleAsync(httpContext, new InvalidOperationException(), CancellationToken.None);

        Assert.True(handled);
        Assert.Equal(StatusCodes.Status499ClientClosedRequest, httpContext.Response.StatusCode);
    }

    [Fact]
    public async Task AnErrorWhileTheClientIsWaiting_IsLeftToTheOtherHandlers()
    {
        var handled = await _handler.TryHandleAsync(
            new DefaultHttpContext(),
            new InvalidOperationException(),
            CancellationToken.None);

        Assert.False(handled);
    }
}
