using Microsoft.Data.SqlClient;

namespace SupportTicketTracker.Infrastructure.Persistence;

public static class DatabaseExceptionExtensions
{
    // SQL Server errors of this severity and above mean that the connection itself failed.
    private const byte ConnectionFailureSeverity = 20;

    public static bool IsDatabaseUnavailable(this Exception exception)
    {
        for (Exception? current = exception; current is not null; current = current.InnerException)
        {
            if (current is SqlException { Class: >= ConnectionFailureSeverity })
            {
                return true;
            }
        }

        return false;
    }
}
