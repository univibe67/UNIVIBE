using UniVibe.Application.DTOs.Auth.Requests;
using UniVibe.Application.DTOs.Auth.Responses;

namespace UniVibe.Application.Interfaces
{
    public interface IAuthService
    {
        Task<string> InitiateRegistrationAsync(
            RegisterInitRequest request,
            CancellationToken cancellationToken = default);

        Task<bool> VerifyTokenAsync(
            string token,
            CancellationToken cancellationToken = default);

        Task<string> GetVerificationRedirectUrlAsync(
            string token,
            string? redirectUrl = null,
            CancellationToken cancellationToken = default);

        Task<RegistrationDetailsResponse> GetRegistrationDetailsByTokenAsync(
            string token,
            CancellationToken cancellationToken = default);

        Task<LoginResponse> CompleteRegistrationAsync(
            RegisterCompleteRequest request,
            CancellationToken cancellationToken = default);

        Task<LoginResponse> LoginAsync(
            LoginRequest request,
            CancellationToken cancellationToken = default);

        Task<LoginResponse> RefreshTokenAsync(
            RefreshTokenRequest request,
            CancellationToken cancellationToken = default);

        Task<string> ForgotPasswordAsync(
            ForgotPasswordRequest request,
            CancellationToken cancellationToken = default);

        Task<string> ResetPasswordAsync(
            ResetPasswordRequest request,
            CancellationToken cancellationToken = default);
    }
}