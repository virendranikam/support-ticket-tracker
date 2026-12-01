using System.Text.Json;
using System.Text.Json.Serialization;

namespace SupportTicketTracker.Api.Serialization;

// JsonStringEnumConverter names the .NET type in its errors. This one lists the allowed values.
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
