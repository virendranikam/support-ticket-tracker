using Microsoft.Data.SqlClient;

namespace SupportTicketTracker.Infrastructure.Persistence;

public static class DatabaseExceptionExtensions
{
    // SQL Server errors of this severity and above mean that the connection itself failed.
    private const byte ConnectionFailureSeverity = 20;

    private const int CommandOrConnectionTimeout = -2;
    private const int CannotOpenDatabase = 4060;
    private const int LoginFailed = 18456;
    private const int AzureSqlServiceError = 40197;
    private const int AzureSqlServiceBusy = 40501;
    private const int AzureSqlDatabaseUnavailable = 40613;

    private static readonly int[] UnavailableErrorNumbers =
    [
        CommandOrConnectionTimeout,
        CannotOpenDatabase,
        LoginFailed,
        AzureSqlServiceError,
        AzureSqlServiceBusy,
        AzureSqlDatabaseUnavailable,
    ];

    public static bool IsDatabaseUnavailable(this Exception exception)
    {
        for (Exception? current = exception; current is not null; current = current.InnerException)
        {
            if (current is SqlException sqlException
                && (sqlException.Class >= ConnectionFailureSeverity
                    || UnavailableErrorNumbers.Contains(sqlException.Number)))
            {
                return true;
            }
        }

        return false;
    }
}
