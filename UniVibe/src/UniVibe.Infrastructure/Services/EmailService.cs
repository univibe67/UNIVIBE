using Microsoft.Extensions.Configuration;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using UniVibe.Application.Interfaces;

namespace UniVibe.Infrastructure.Services
{
    public class EmailService : IEmailService
    {
        private readonly IConfiguration _configuration;
        private readonly HttpClient _httpClient;

        public EmailService(IConfiguration configuration, HttpClient httpClient)
        {
            _configuration = configuration;
            _httpClient = httpClient;
        }

        public async Task SendEmailAsync(
            string toEmail,
            string subject,
            string body,
            CancellationToken cancellationToken = default)
        {
            var emailSettings = _configuration.GetSection("EmailSettings");
            var apiKey = emailSettings["Password"];
            var senderEmail = emailSettings["SenderEmail"];
            var senderName = emailSettings["SenderName"] ?? "UniVibe";

            if (string.IsNullOrWhiteSpace(apiKey))
                throw new InvalidOperationException("E-posta servisi yapılandırması eksik: EmailSettings:Password (Brevo API Key) tanımlanmamış.");

            if (string.IsNullOrWhiteSpace(senderEmail))
                throw new InvalidOperationException("E-posta servisi yapılandırması eksik: EmailSettings:SenderEmail tanımlanmamış.");

            var apiUrl = "https://api.brevo.com/v3/smtp/email";

            var payload = new
            {
                sender = new { name = senderName, email = senderEmail },
                to = new[] { new { email = toEmail } },
                subject = subject,
                htmlContent = body
            };

            var jsonContent = JsonSerializer.Serialize(payload);

            using var request = new HttpRequestMessage(HttpMethod.Post, apiUrl)
            {
                Content = new StringContent(jsonContent, Encoding.UTF8, "application/json")
            };

            request.Headers.Add("api-key", apiKey);
            request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));

            using var response = await _httpClient.SendAsync(request, cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                var errorResponse = await response.Content.ReadAsStringAsync(cancellationToken);
                throw new Exception($"Brevo API Error ({response.StatusCode}): {errorResponse}");
            }
        }
    }
}