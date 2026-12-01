using System.Diagnostics.CodeAnalysis;
using System.Text.Json;

namespace SupportTicketTracker.Api.Serialization;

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
