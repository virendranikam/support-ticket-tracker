using System.Text.Json;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.AspNetCore.Mvc.ModelBinding.Metadata;
using Microsoft.OpenApi;
using TicketTracker.Api.ModelBinding;
using TicketTracker.Api.Serialization;
using TicketTracker.Application.Tickets;
using TicketTracker.Domain.Tickets;
using TicketTracker.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

// The API contract is snake_case throughout (created_at, in_progress, page_size), matching the
// field names in the ticket data model. C# code keeps its usual PascalCase names.
builder.Services
    .AddControllers(options =>
    {
        options.ModelBinderProviders.Insert(0, new SnakeCaseEnumModelBinderProvider());

        // Validation errors are keyed by the JSON property name ("title"), not the C# one ("Title").
        options.ModelMetadataDetailsProviders.Add(
            new SystemTextJsonValidationMetadataProvider(JsonNamingPolicy.SnakeCaseLower));
    })
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower;
        options.JsonSerializerOptions.Converters.Add(new SnakeCaseEnumJsonConverter<TicketStatus>());
        options.JsonSerializerOptions.Converters.Add(new SnakeCaseEnumJsonConverter<TicketPriority>());
    })
    .ConfigureApiBehaviorOptions(options =>
    {
        // When a request body is missing or cannot be read, ASP.NET Core reports the real problem
        // under an empty key (no body) or a JSON path key such as "$.status". It also adds a
        // misleading "The request field is required." error for the action parameter. Remove that
        // second entry so the response names only the real problem.
        var createValidationProblem = options.InvalidModelStateResponseFactory;
        options.InvalidModelStateResponseFactory = context =>
        {
            var bodyWasNotRead = context.ModelState.Keys.Any(key => key.Length == 0 || key.StartsWith('$'));
            if (bodyWasNotRead)
            {
                var bodyParameters = context.ActionDescriptor.Parameters
                    .Where(parameter => parameter.BindingInfo?.BindingSource == BindingSource.Body);

                foreach (var bodyParameter in bodyParameters)
                {
                    context.ModelState.Remove(bodyParameter.Name);
                }
            }

            return createValidationProblem(context);
        };
    });

// Every error response (validation, not found, unhandled exception) has a ProblemDetails body.
builder.Services.AddProblemDetails();

builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo { Title = "Support Ticket Tracker API", Version = "v1" });
    options.SupportNonNullableReferenceTypes();

    var xmlDocumentationFile = $"{typeof(Program).Assembly.GetName().Name}.xml";
    options.IncludeXmlComments(Path.Combine(AppContext.BaseDirectory, xmlDocumentationFile));
});

builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddScoped<TicketService>();
builder.Services.AddInfrastructure();

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();

    // A convenience for local runs. Elsewhere, applying migrations is a deliberate deployment step.
    await app.Services.MigrateDatabaseAsync();
}
else
{
    app.UseHsts();
    app.UseHttpsRedirection();
}

app.MapControllers();

app.Run();
