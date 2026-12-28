using Hangfire;
using Scalar.AspNetCore;
using Serilog;
using UniVibe.API;
using UniVibe.API.Hubs;
using UniVibe.Application;
using UniVibe.Application.Interfaces;
using UniVibe.Application.Middlewares;
using UniVibe.Infrastructure;
using UniVibe.Infrastructure.Extensions;

Environment.SetEnvironmentVariable("DOTNET_USE_POLLING_FILE_WATCHER", "true");

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddUniVibeSerilog(builder.Configuration);
builder.Host.UseSerilog();

builder.Services.AddApplicationServices();
builder.Services.AddInfrastructureServices(builder.Configuration);
builder.Services.AddWebAPIServices(builder.Configuration);


builder.Services.AddHealthChecks();

var app = builder.Build();

app.UseForwardedHeaders();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi("/openapi/{documentName}.json");
    app.MapScalarApiReference("/scalar", options =>
    {
        options
            .WithOpenApiRoutePattern("/openapi/{documentName}.json")
            .AddPreferredSecuritySchemes("Bearer")
            .EnablePersistentAuthentication()
            .SortTagsAlphabetically()
            .SortOperationsByMethod();
    });
    app.UseHangfireDashboard("/hangfire");
}

app.UseHttpsRedirection();
app.UseRequestLocalization();
app.UseCors("FrontendPolicy");

app.UseMiddleware<ExceptionHandlingMiddleware>();
app.UseMiddleware<RequestLoggingMiddleware>();
app.UseRateLimiter();

app.UseAuthentication();
app.UseAuthorization();

using (var scope = app.Services.CreateScope())
{
    var recurringJobManager = scope.ServiceProvider.GetRequiredService<IRecurringJobManager>();

    recurringJobManager.AddOrUpdate<IEventBackgroundService>(
        "check-completed-events",
        service => service.CheckAndUpdateCompletedEventsAsync(CancellationToken.None),
        "*/15 * * * *"
    );
}

app.MapControllers();
app.MapHealthChecks("/health");

app.MapHub<EventChatHub>("/hubs/event-chat");

app.Run();