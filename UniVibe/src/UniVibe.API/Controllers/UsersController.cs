using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniVibe.Application.Common;
using UniVibe.Application.DTOs.User.Requests;
using UniVibe.Application.DTOs.User.Responses;
using UniVibe.Application.Interfaces;

namespace UniVibe.API.Controllers
{
    [Route("api/users")]
    [ApiController]
    [Authorize]
    public sealed class UsersController : ControllerBase
    {
        private readonly IUserService _userService;

        public UsersController(IUserService userService)
        {
            _userService = userService;
        }

        [HttpPost("profile/picture")]
        public async Task<IActionResult> UploadProfilePicture(
            IFormFile profileImage,
            CancellationToken cancellationToken = default)
        {
            var userId = User.GetUserId();
            var newImageUrl = await _userService.UploadProfilePictureAsync(userId, profileImage, cancellationToken);

            return Ok(ApiResponse<string>.Success(newImageUrl));
        }

        [HttpPut("profile")]
        public async Task<IActionResult> UpdateProfile(
            [FromBody] UpdateUserProfileRequest updateDto,
            CancellationToken cancellationToken = default)
        {
            var userId = User.GetUserId();
            var message = await _userService.UpdateProfileAsync(userId, updateDto, cancellationToken);

            return Ok(ApiResponse<string>.Success(message));
        }

        [HttpGet("profile/me")]
        public async Task<IActionResult> GetMyProfile(CancellationToken cancellationToken = default)
        {
            var userId = User.GetUserId();
            var profileData = await _userService.GetUserProfileAsync(userId, cancellationToken);

            return Ok(ApiResponse<UserProfileResponse>.Success(profileData));
        }

        [HttpGet("profile/{username}")]
        public async Task<IActionResult> GetProfileByUsername(
            string username,
            CancellationToken cancellationToken = default)
        {
            var profileData = await _userService.GetProfileByUsernameAsync(username, cancellationToken);
            return Ok(ApiResponse<PublicUserProfileResponse>.Success(profileData));
        }

        [HttpDelete("account")]
        public async Task<IActionResult> DeleteAccount(CancellationToken cancellationToken = default)
        {
            var userId = User.GetUserId();
            var message = await _userService.DeleteAccountAsync(userId, cancellationToken);

            return Ok(ApiResponse<string>.Success(message));
        }

        [HttpPost("password/change")]
        public async Task<IActionResult> ChangePassword(
            [FromBody] ChangePasswordRequest request,
            CancellationToken cancellationToken = default)
        {
            var userId = User.GetUserId();
            var message = await _userService.ChangePasswordAsync(userId, request, cancellationToken);

            return Ok(ApiResponse<string>.Success(message));
        }
    }
}