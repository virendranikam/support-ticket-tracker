using Microsoft.AspNetCore.Diagnostics;

namespace SupportTicketTracker.Api.ErrorHandling;

/// <summary>
/// SQL Server reports a query cancelled by a disconnecting client as a failed query. Nobody is
/// waiting for the answer, so it is not logged as a server error.
/// </summary>
public sealed class ClientDisconnectedExceptionHandler : IExceptionHandler
{
    public ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        if (!httpContext.RequestAborted.IsCancellationRequested)
        {
            return ValueTask.FromResult(false);
        }

        httpContext.Response.StatusCode = StatusCodes.Status499ClientClosedRequest;
        return ValueTask.FromResult(true);
    }
}
