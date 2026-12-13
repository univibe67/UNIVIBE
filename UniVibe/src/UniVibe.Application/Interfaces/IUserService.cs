using Microsoft.AspNetCore.Http;
using UniVibe.Application.DTOs.User.Requests;
using UniVibe.Application.DTOs.User.Responses;

namespace UniVibe.Application.Interfaces
{
    public interface IUserService
    {
        Task<string> UploadProfilePictureAsync(
            Guid userId,
            IFormFile profileImage,
            CancellationToken cancellationToken = default);

        Task<string> UpdateProfileAsync(
            Guid userId,
            UpdateUserProfileRequest updateDto,
            CancellationToken cancellationToken = default);

        Task<UserProfileResponse> GetUserProfileAsync(
            Guid userId,
            CancellationToken cancellationToken = default);

        Task<PublicUserProfileResponse> GetProfileByUsernameAsync(
            string username,
            CancellationToken cancellationToken = default);

        Task<string> DeleteAccountAsync(
            Guid userId,
            CancellationToken cancellationToken = default);

        Task<string> ChangePasswordAsync(
            Guid userId,
            ChangePasswordRequest request,
            CancellationToken cancellationToken = default);
    }
}