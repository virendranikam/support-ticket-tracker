using Microsoft.AspNetCore.Mvc.ModelBinding;
using TicketTracker.Api.Serialization;

namespace TicketTracker.Api.ModelBinding;

/// <summary>
/// Binds enum values from the route or query string using the same snake_case names as the JSON
/// body, for example <c>?status=in_progress</c>.
/// </summary>
public sealed class SnakeCaseEnumModelBinder : IModelBinder
{
    public Task BindModelAsync(ModelBindingContext bindingContext)
    {
        var valueResult = bindingContext.ValueProvider.GetValue(bindingContext.ModelName);
        if (valueResult == ValueProviderResult.None)
        {
            return Task.CompletedTask;
        }

        bindingContext.ModelState.SetModelValue(bindingContext.ModelName, valueResult);

        var text = valueResult.FirstValue;
        if (string.IsNullOrEmpty(text))
        {
            // "?status=" means "no value", the same as leaving the parameter out.
            return Task.CompletedTask;
        }

        var enumType = bindingContext.ModelMetadata.UnderlyingOrModelType;
        if (SnakeCaseEnumNames.TryParse(enumType, text, out var value))
        {
            bindingContext.Result = ModelBindingResult.Success(value);
        }
        else
        {
            bindingContext.ModelState.TryAddModelError(
                bindingContext.ModelName,
                $"Value must be one of: {SnakeCaseEnumNames.DescribeAllowedValues(enumType)}.");
        }

        return Task.CompletedTask;
    }
}
