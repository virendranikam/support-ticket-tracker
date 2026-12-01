using Microsoft.AspNetCore.Mvc.ModelBinding;
using SupportTicketTracker.Api.Serialization;

namespace SupportTicketTracker.Api.ModelBinding;

public sealed class ApiEnumModelBinder : IModelBinder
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
        if (string.IsNullOrEmpty(text) && bindingContext.ModelMetadata.IsReferenceOrNullableType)
        {
            // Treat "?status=" like a missing parameter.
            bindingContext.Result = ModelBindingResult.Success(model: null);
            return Task.CompletedTask;
        }

        var enumType = bindingContext.ModelMetadata.UnderlyingOrModelType;
        if (ApiEnumNames.TryParse(enumType, text, out var value))
        {
            bindingContext.Result = ModelBindingResult.Success(value);
        }
        else
        {
            bindingContext.ModelState.TryAddModelError(
                bindingContext.ModelName,
                $"Value must be one of: {ApiEnumNames.DescribeAllowedValues(enumType)}.");
        }

        return Task.CompletedTask;
    }
}
