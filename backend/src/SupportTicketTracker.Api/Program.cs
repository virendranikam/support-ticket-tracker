using System.Text.Json;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.AspNetCore.Mvc.ModelBinding.Metadata;
using Microsoft.OpenApi;
using SupportTicketTracker.Api.ErrorHandling;
using SupportTicketTracker.Api.ModelBinding;
using SupportTicketTracker.Api.Serialization;
using SupportTicketTracker.Application.Tickets;
using SupportTicketTracker.Domain.Tickets;
using SupportTicketTracker.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

builder.Services
    .AddControllers(options =>
    {
        options.ModelBinderProviders.Insert(0, new SnakeCaseEnumModelBinderProvider());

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
        // For an unreadable body MVC also reports the action parameter as missing. Keep only the
        // real error, which has an empty key or a JSON path such as "$.status".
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

builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<DatabaseUnavailableHandler>();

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

    try
    {
        await app.Services.MigrateDatabaseAsync();
    }
    catch (Exception exception) when (exception.IsDatabaseUnavailable())
    {
        app.Logger.LogCritical("The API cannot start because SQL Server is not reachable. {Reason}", exception.Message);
        await app.DisposeAsync();
        Environment.ExitCode = 1;
        return;
    }
}
else
{
    app.UseHsts();
    app.UseHttpsRedirection();
}

app.MapControllers();

app.Run();
