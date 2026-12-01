using SupportTicketTracker.Api;
using SupportTicketTracker.Application.Tickets;
using SupportTicketTracker.Infrastructure.Persistence;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddSnakeCaseControllers();
builder.Services.AddProblemDetailsErrorHandling();
builder.Services.AddSwaggerDocumentation();

builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddScoped<TicketManagementService>();
builder.Services.AddPersistence();

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();

    try
    {
        await app.Services.ApplyDatabaseMigrationsAsync();
    }
    catch (Exception exception) when (exception.IsDatabaseUnavailable())
    {
        app.Logger.LogCritical("The API cannot start because the database is not available. {Reason}", exception.Message);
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
