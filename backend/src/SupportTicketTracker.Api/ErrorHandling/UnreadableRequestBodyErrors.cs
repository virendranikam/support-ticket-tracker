using Microsoft.AspNetCore.Mvc.Abstractions;
using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace SupportTicketTracker.Api.ErrorHandling;

public static class UnreadableRequestBodyErrors
{
    private const string DotNetTypeMismatchMessage = "could not be converted to";

    /// <summary>
    /// For an unreadable body MVC also reports the action parameter as missing, and it names .NET
    /// types. This keeps only the real error, whose key is empty or a JSON path such as "$.status",
    /// and describes a type mismatch in plain language.
    /// </summary>
    public static void Clarify(ModelStateDictionary modelState, ActionDescriptor actionDescriptor)
    {
        var bodyErrorKeys = modelState.Keys.Where(key => key.Length == 0 || key.StartsWith('$')).ToList();
        if (bodyErrorKeys.Count == 0)
        {
            return;
        }

        RemoveMissingParameterErrors(modelState, actionDescriptor);

        foreach (var key in bodyErrorKeys)
        {
            ReplaceTypeMismatchErrors(modelState, key);
        }
    }

    private static void RemoveMissingParameterErrors(ModelStateDictionary modelState, ActionDescriptor actionDescriptor)
    {
        var bodyParameters = actionDescriptor.Parameters
            .Where(parameter => parameter.BindingInfo?.BindingSource == BindingSource.Body);

        foreach (var bodyParameter in bodyParameters)
        {
            modelState.Remove(bodyParameter.Name);
        }
    }

    private static void ReplaceTypeMismatchErrors(ModelStateDictionary modelState, string key)
    {
        var errors = modelState[key]!.Errors;
        for (var index = 0; index < errors.Count; index++)
        {
            if (errors[index].ErrorMessage.Contains(DotNetTypeMismatchMessage))
            {
                errors[index] = new ModelError("The value has the wrong type.");
            }
        }
    }
}
