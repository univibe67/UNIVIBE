using UniVibe.Domain.Entities;

namespace UniVibe.Application.Interfaces.Repositories
{
    public interface IFeedbackRepository : IRepository<Feedback>
    {
        Task<List<Feedback>> GetAllFeedbacksWithUserAsync(CancellationToken cancellationToken = default);
        Task<Feedback?> GetFeedbackWithUserByIdAsync(Guid id, bool trackChanges = false, CancellationToken cancellationToken = default);
        Task<int> GetTodayFeedbackCountByUserIdAsync(Guid userId, CancellationToken cancellationToken = default);
    }
}