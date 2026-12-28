using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OpenApi;
using Microsoft.Extensions.Localization;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using System.Text;
using System.Text.Json;
using System.Threading.RateLimiting;
using UniVibe.Application.Common;

namespace UniVibe.API
{
    public static class DependencyInjection
    {
        private static readonly JsonSerializerOptions SerializerOptions = new()
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        };

        public static IServiceCollection AddWebAPIServices(this IServiceCollection services, IConfiguration configuration)
        {
            services.AddControllers();
            services.AddSignalR();
            services.AddHttpContextAccessor();

            services.Configure<ForwardedHeadersOptions>(options =>
            {
                options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
                options.KnownIPNetworks.Clear();
                options.KnownProxies.Clear();
            });

            services.AddRateLimiter(options =>
            {
                options.AddPolicy("LoginLimit", context =>
                {
                    var ip = context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
                    var email = TryExtractEmailFromRequest(context.Request);

                    if (!string.IsNullOrWhiteSpace(email))
                    {
                        return RateLimitPartition.GetFixedWindowLimiter($"login:{ip}:{email}", _ => new FixedWindowRateLimiterOptions
                        {
                            PermitLimit = 8,
                            Window = TimeSpan.FromMinutes(15),
                            QueueLimit = 0,
                            AutoReplenishment = true
                        });
                    }

                    return RateLimitPartition.GetFixedWindowLimiter($"login-ip:{ip}", _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 200,
                        Window = TimeSpan.FromMinutes(15),
                        QueueLimit = 0,
                        AutoReplenishment = true
                    });
                });

                options.AddPolicy("StrictAuthLimit", context =>
                {
                    var ip = context.Connection.RemoteIpAddress?.ToString() ?? "unknown";

                    return RateLimitPartition.GetFixedWindowLimiter($"strict:{ip}", _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 60,
                        Window = TimeSpan.FromMinutes(15),
                        QueueLimit = 0,
                        AutoReplenishment = true
                    });
                });

                options.OnRejected = async (context, token) =>
                {
                    var localizationService = context.HttpContext.RequestServices.GetRequiredService<IStringLocalizer<SharedResources>>();

                    var message = localizationService["Res_RateLimit_TooManyRequests"].Value;

                    context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
                    context.HttpContext.Response.ContentType = "application/json";

                    var responseObj = ApiResponse<object>.Fail(message);

                    var jsonResponse = JsonSerializer.Serialize(responseObj, SerializerOptions);

                    await context.HttpContext.Response.WriteAsync(jsonResponse, token);
                };
            });

            services.AddCors(options =>
            {
                options.AddPolicy("FrontendPolicy", policyBuilder =>
                {
                    policyBuilder
                        .WithOrigins(
                            "https://univibe-three.vercel.app",
                            "https://univibe-git-main-univibe67s-projects.vercel.app",
                            "http://localhost:3000"
                        )
                        .AllowAnyMethod()
                        .AllowAnyHeader()
                        .AllowCredentials();
                });
            });

            services.Configure<ApiBehaviorOptions>(options =>
            {
                options.InvalidModelStateResponseFactory = context =>
                {
                    var errors = context.ModelState.Values
                        .SelectMany(v => v.Errors)
                        .Select(e => e.ErrorMessage)
                        .ToList();

                    return new BadRequestObjectResult(ApiResponse<object>.Fail(errors));
                };
            });

            services.AddMemoryCache(options =>
            {
                options.SizeLimit = 1024;
            });

            services.AddLocalization();

            services.Configure<RequestLocalizationOptions>(options =>
            {
                var supportedCultures = new[] { "tr-TR", "en-US" };
                options.SetDefaultCulture("tr-TR")
                       .AddSupportedCultures(supportedCultures)
                       .AddSupportedUICultures(supportedCultures);
            });

            services.AddAuthentication(options =>
            {
                options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
                options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
            })
            .AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    ValidIssuer = configuration["Jwt:Issuer"] ?? "UniVibe",
                    ValidAudience = configuration["Jwt:Audience"] ?? "UniVibeUsers",
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(configuration["Jwt:Key"]!)),
                    ClockSkew = TimeSpan.Zero
                };

                options.Events = new JwtBearerEvents
                {
                    OnMessageReceived = context =>
                    {
                        var accessToken = context.Request.Query["access_token"];
                        var path = context.HttpContext.Request.Path;

                        if (!string.IsNullOrEmpty(accessToken) &&
                            path.StartsWithSegments("/hubs", StringComparison.OrdinalIgnoreCase))
                        {
                            context.Token = accessToken;
                        }

                        return Task.CompletedTask;
                    }
                };
            });

            services.AddEndpointsApiExplorer();
            services.AddOpenApi("v1", options =>
            {
                options.AddDocumentTransformer((document, context, cancellationToken) =>
                {
                    document.Info = new OpenApiInfo
                    {
                        Title = "UniVibe API",
                        Version = "v1"
                    };

                    document.Components ??= new OpenApiComponents();
                    document.Components.SecuritySchemes ??=
                        new Dictionary<string, IOpenApiSecurityScheme>();
                    document.Components.SecuritySchemes["Bearer"] = new OpenApiSecurityScheme
                    {
                        Type = SecuritySchemeType.Http,
                        Scheme = "bearer",
                        BearerFormat = "JWT",
                        Description = "JWT access token'ınızı girin. 'Bearer ' öneki eklemeyin."
                    };

                    return Task.CompletedTask;
                });

                options.AddOperationTransformer((operation, context, cancellationToken) =>
                {
                    var endpointMetadata = context.Description.ActionDescriptor.EndpointMetadata;
                    var requiresAuthorization = endpointMetadata.OfType<IAuthorizeData>().Any();
                    var allowsAnonymous = endpointMetadata.OfType<IAllowAnonymous>().Any();

                    if (requiresAuthorization && !allowsAnonymous)
                    {
                        var bearerScheme = new OpenApiSecuritySchemeReference("Bearer", context.Document);
                        operation.Security =
                        [
                            new OpenApiSecurityRequirement
                            {
                                [bearerScheme] = []
                            }
                        ];
                    }

                    return Task.CompletedTask;
                });
            });

            return services;
        }

        private static string? TryExtractEmailFromRequest(HttpRequest request)
        {
            if (!string.IsNullOrWhiteSpace(request.Query["email"]))
            {
                return request.Query["email"].ToString().Trim().ToLowerInvariant();
            }

            var headerEmail = request.Headers["X-User-Email"].FirstOrDefault();
            if (!string.IsNullOrWhiteSpace(headerEmail))
            {
                return headerEmail.Trim().ToLowerInvariant();
            }

            return null;
        }
    }
}