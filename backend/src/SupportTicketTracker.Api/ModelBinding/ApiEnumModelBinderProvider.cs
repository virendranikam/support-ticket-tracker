using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace SupportTicketTracker.Api.ModelBinding;

public sealed class ApiEnumModelBinderProvider : IModelBinderProvider
{
    public IModelBinder? GetBinder(ModelBinderProviderContext context) =>
        context.Metadata.UnderlyingOrModelType.IsEnum ? new ApiEnumModelBinder() : null;
}
