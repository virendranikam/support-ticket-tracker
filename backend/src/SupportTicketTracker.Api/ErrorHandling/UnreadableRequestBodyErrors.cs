using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace SupportTicketTracker.Api.ErrorHandling;

public static class UnreadableRequestBodyErrors
{
    /// <summary>
    /// For an unreadable body MVC also reports the action parameter as missing. This removes that
    /// misleading error and keeps the real one, which has an empty key or a JSON path such as "$.status".
    /// </summary>
    public static void RemoveMissingParameterError(ActionContext context)
    {
        var bodyIsUnreadable = context.ModelState.Keys.Any(key => key.Length == 0 || key.StartsWith('$'));
        if (!bodyIsUnreadable)
        {
            return;
        }

        var bodyParameters = context.ActionDescriptor.Parameters
            .Where(parameter => parameter.BindingInfo?.BindingSource == BindingSource.Body);

        foreach (var bodyParameter in bodyParameters)
        {
            context.ModelState.Remove(bodyParameter.Name);
        }
    }
}
