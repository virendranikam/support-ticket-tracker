using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.Mvc.ModelBinding.Metadata;
using Microsoft.OpenApi;
using SupportTicketTracker.Api.ErrorHandling;
using SupportTicketTracker.Api.ModelBinding;
using SupportTicketTracker.Api.Serialization;
using SupportTicketTracker.Domain.Tickets;

namespace SupportTicketTracker.Api;

public static class ApiServiceCollectionExtensions
{
    public static IServiceCollection AddTicketControllers(this IServiceCollection services)
    {
        services
            .AddControllers(options =>
            {
                options.ModelBinderProviders.Insert(0, new ApiEnumModelBinderProvider());
                options.ModelMetadataDetailsProviders.Add(
                    new SystemTextJsonValidationMetadataProvider(JsonNamingPolicy.SnakeCaseLower));
            })
            .AddJsonOptions(options =>
            {
                // The data model spells its fields created_at and updated_at.
                options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower;
                options.JsonSerializerOptions.Converters.Add(new ApiEnumJsonConverter<TicketStatus>());
                options.JsonSerializerOptions.Converters.Add(new ApiEnumJsonConverter<TicketPriority>());
            })
            .ConfigureApiBehaviorOptions(options =>
            {
                var createDefaultResponse = options.InvalidModelStateResponseFactory;
                options.InvalidModelStateResponseFactory = context =>
                {
                    UnreadableRequestBodyErrors.Clarify(context.ModelState, context.ActionDescriptor);
                    return createDefaultResponse(context);
                };
            });

        return services;
    }

    public static IServiceCollection AddProblemDetailsErrorHandling(this IServiceCollection services)
    {
        services.AddProblemDetails();
        services.AddExceptionHandler<ClientDisconnectedExceptionHandler>();
        services.AddExceptionHandler<DatabaseUnavailableExceptionHandler>();

        return services;
    }

    public static IServiceCollection AddSwaggerDocumentation(this IServiceCollection services)
    {
        services.AddSwaggerGen(options =>
        {
            options.SwaggerDoc("v1", new OpenApiInfo { Title = "Support Ticket Tracker API", Version = "v1" });
            options.SupportNonNullableReferenceTypes();
            options.CustomOperationIds(apiDescription =>
                (apiDescription.ActionDescriptor as ControllerActionDescriptor)?.ActionName);

            var xmlDocumentationFileName = $"{typeof(Program).Assembly.GetName().Name}.xml";
            options.IncludeXmlComments(Path.Combine(AppContext.BaseDirectory, xmlDocumentationFileName));
        });

        return services;
    }
}
