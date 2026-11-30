using System.Text.Json;
using System.Text.Json.Serialization;

namespace TicketTracker.Api.Serialization;

/// <summary>
/// Reads and writes an enum as its snake_case name. Unlike the built-in string enum converter it
/// rejects numbers, and its error message lists the allowed values instead of a .NET type name.
/// </summary>
public sealed class SnakeCaseEnumJsonConverter<TEnum> : JsonConverter<TEnum>
    where TEnum : struct, Enum
{
    public override TEnum Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        if (reader.TokenType == JsonTokenType.String
            && SnakeCaseEnumNames.TryParse(typeof(TEnum), reader.GetString(), out var value))
        {
            return (TEnum)value;
        }

        throw new JsonException($"Value must be one of: {SnakeCaseEnumNames.DescribeAllowedValues(typeof(TEnum))}.");
    }

    public override void Write(Utf8JsonWriter writer, TEnum value, JsonSerializerOptions options) =>
        writer.WriteStringValue(SnakeCaseEnumNames.ToName(value));
}
