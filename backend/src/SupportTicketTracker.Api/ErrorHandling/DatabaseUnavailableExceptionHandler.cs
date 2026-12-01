using Microsoft.AspNetCore.Diagnostics;
using SupportTicketTracker.Infrastructure.Persistence;

namespace SupportTicketTracker.Api.ErrorHandling;

public sealed class DatabaseUnavailableExceptionHandler(
    IProblemDetailsService problemDetailsService,
    ILogger<DatabaseUnavailableExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        if (!exception.IsDatabaseUnavailable())
        {
            return false;
        }

        logger.LogError(exception, "The database could not be reached");

        httpContext.Response.StatusCode = StatusCodes.Status503ServiceUnavailable;
        return await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            ProblemDetails =
            {
                Status = StatusCodes.Status503ServiceUnavailable,
                Title = "Service unavailable",
                Detail = "The ticket database cannot be reached. Please try again in a moment.",
            },
        });
    }
}
