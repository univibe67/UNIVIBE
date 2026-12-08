using UniVibe.Application.Common;
using UniVibe.Application.DTOs.User.Responses;
using UniVibe.Domain.Enums;

namespace UniVibe.Application.Interfaces
{
    public interface IAdminUserService
    {
        Task<PaginatedResult<UserListResponse>> GetAllUsersAsync(
            int pageNumber,
            int pageSize,
            CancellationToken cancellationToken = default);

        Task<string> ChangeUserRoleAsync(
            Guid userId,
            UserRole newRole,
            Guid currentAdminId,
            CancellationToken cancellationToken = default);

        Task<string> SuspendUserAsync(
            Guid userId,
            Guid currentAdminId,
            CancellationToken cancellationToken = default);

        Task<string> ActivateUserAsync(
            Guid userId,
            CancellationToken cancellationToken = default);

        Task<string> DeleteUserAsync(
            Guid userId,
            Guid currentAdminId,
            CancellationToken cancellationToken = default);
    }
}