using System.Diagnostics.CodeAnalysis;
using System.Text.Json;

namespace SupportTicketTracker.Api.Serialization;

/// <summary>Enum values as the API spells them, for example "in_progress".</summary>
public static class ApiEnumNames
{
    public static string ToName(Enum value) => ToApiName(value.ToString());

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
        string.Join(", ", Enum.GetNames(enumType).Select(ToApiName));

    private static string ToApiName(string memberName) => JsonNamingPolicy.SnakeCaseLower.ConvertName(memberName);
}
