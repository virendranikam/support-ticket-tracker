using System.Diagnostics.CodeAnalysis;
using System.Text.Json;

namespace TicketTracker.Api.Serialization;

/// <summary>
/// Maps enum members to the snake_case names used on the wire (<c>InProgress</c> becomes
/// <c>in_progress</c>). The JSON converter and the query-string binder share it, so a value is
/// spelled the same way everywhere in the API.
/// </summary>
public static class SnakeCaseEnumNames
{
    public static string ToName(Enum value) => ToSnakeCase(value.ToString());

    public static bool TryParse(Type enumType, string? name, [NotNullWhen(true)] out object? value)
    {
        foreach (var candidate in Enum.GetValues(enumType))
        {
            if (string.Equals(ToName((Enum)candidate), name, StringComparison.Ordinal))
            {
                value = candidate;
                return true;
            }
        }

        value = null;
        return false;
    }

    public static string DescribeAllowedValues(Type enumType) =>
        string.Join(", ", Enum.GetNames(enumType).Select(ToSnakeCase));

    private static string ToSnakeCase(string memberName) => JsonNamingPolicy.SnakeCaseLower.ConvertName(memberName);
}
