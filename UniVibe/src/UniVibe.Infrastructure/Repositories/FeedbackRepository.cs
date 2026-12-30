using Microsoft.EntityFrameworkCore;
using UniVibe.Application.Interfaces.Repositories;
using UniVibe.Domain.Entities;
using UniVibe.Infrastructure.Persistence.Context;

namespace UniVibe.Infrastructure.Repositories
{
    public class FeedbackRepository : Repository<Feedback>, IFeedbackRepository
    {
        public FeedbackRepository(UniVibeDbContext context) : base(context) { }

        public async Task<List<Feedback>> GetAllFeedbacksWithUserAsync(CancellationToken cancellationToken = default)
        {
            return await _context.Set<Feedback>()
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Include(f => f.User)
                .Where(f => !f.IsDeleted)
                .OrderByDescending(f => f.CreatedAt)
                .ToListAsync(cancellationToken);
        }

        public async Task<Feedback?> GetFeedbackWithUserByIdAsync(
            Guid id,
            bool trackChanges = false,
            CancellationToken cancellationToken = default)
        {
            var query = _context.Set<Feedback>()
                .IgnoreQueryFilters()
                .Include(f => f.User)
                .Where(f => !f.IsDeleted)
                .AsQueryable();

            if (!trackChanges)
            {
                query = query.AsNoTracking();
            }

            return await query.FirstOrDefaultAsync(f => f.Id == id, cancellationToken);
        }

        public async Task<int> GetTodayFeedbackCountByUserIdAsync(
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            var todayUtc = DateTime.UtcNow.Date;

            return await _context.Set<Feedback>()
                .CountAsync(f => f.UserId == userId && f.CreatedAt >= todayUtc && !f.IsDeleted, cancellationToken);
        }
    }
}