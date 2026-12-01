using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace SupportTicketTracker.Api.ModelBinding;

public sealed class SnakeCaseEnumModelBinderProvider : IModelBinderProvider
{
    public IModelBinder? GetBinder(ModelBinderProviderContext context) =>
        context.Metadata.UnderlyingOrModelType.IsEnum ? new SnakeCaseEnumModelBinder() : null;
}
