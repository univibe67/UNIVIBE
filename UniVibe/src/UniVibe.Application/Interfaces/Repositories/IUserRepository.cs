using UniVibe.Domain.Entities;

namespace UniVibe.Application.Interfaces.Repositories
{
    public interface IUserRepository : IRepository<User>
    {
        Task<User?> GetUserWithDetailsByUsernameAsync(string username, CancellationToken cancellationToken = default);
        Task<User?> GetUserWithDetailsByIdAsync(Guid userId, CancellationToken cancellationToken = default);
        Task<List<User>> GetAllIncludingDeletedAsync(CancellationToken cancellationToken = default);
        Task<User?> GetByIdIncludingDeletedAsync(Guid id, bool trackChanges = false, CancellationToken cancellationToken = default);
        Task<User?> GetByEmailIncludingDeletedAsync(string email, bool trackChanges = false, CancellationToken cancellationToken = default);
        Task<bool> IsUsernameTakenAsync(string username, CancellationToken cancellationToken = default);
        Task<(List<User> Items, int TotalCount)> GetPagedUsersIncludingDeletedAsync(int pageNumber, int pageSize, CancellationToken cancellationToken = default);
        Task LockUserForUpdateAsync(Guid userId, CancellationToken cancellationToken = default);
    }
}