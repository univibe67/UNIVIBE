using Microsoft.EntityFrameworkCore;
using UniVibe.Application.Interfaces.Repositories;
using UniVibe.Domain.Entities;
using UniVibe.Infrastructure.Persistence.Context;

namespace UniVibe.Infrastructure.Repositories
{
    public class UserRepository : Repository<User>, IUserRepository
    {
        public UserRepository(UniVibeDbContext context) : base(context) { }

        public async Task<User?> GetUserWithDetailsByUsernameAsync(
            string username,
            CancellationToken cancellationToken = default)
        {
            var normalizedUsername = username.ToLowerInvariant();

            return await _context.Users
                .AsNoTracking()
                .Include(u => u.Department)
                    .ThenInclude(d => d.Faculty)
                        .ThenInclude(f => f.University)
                .FirstOrDefaultAsync(u => u.Username == normalizedUsername, cancellationToken);
        }

        public async Task<User?> GetUserWithDetailsByIdAsync(
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            return await _context.Users
                .Include(u => u.Department)
                    .ThenInclude(d => d.Faculty)
                        .ThenInclude(f => f.University)
                .FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);
        }

        public async Task<List<User>> GetAllIncludingDeletedAsync(CancellationToken cancellationToken = default)
        {
            return await _context.Set<User>()
                .AsNoTracking()
                .Include(u => u.Department)
                    .ThenInclude(d => d.Faculty)
                        .ThenInclude(f => f.University)
                .IgnoreQueryFilters()
                .OrderByDescending(u => u.CreatedAt)
                .ToListAsync(cancellationToken);
        }

        public async Task<User?> GetByIdIncludingDeletedAsync(
            Guid id,
            bool trackChanges = false,
            CancellationToken cancellationToken = default)
        {
            var query = _context.Set<User>()
                .Include(u => u.Department)
                    .ThenInclude(d => d.Faculty)
                        .ThenInclude(f => f.University)
                .IgnoreQueryFilters()
                .AsQueryable();

            if (!trackChanges)
            {
                query = query.AsNoTracking();
            }

            return await query.FirstOrDefaultAsync(u => u.Id == id, cancellationToken);
        }

        public async Task<User?> GetByEmailIncludingDeletedAsync(
            string email,
            bool trackChanges = false,
            CancellationToken cancellationToken = default)
        {
            var normalizedEmail = email.Trim().ToLowerInvariant();

            var query = _context.Set<User>()
                .IgnoreQueryFilters()
                .Where(u => u.Email.ToLower() == normalizedEmail);

            if (!trackChanges)
            {
                query = query.AsNoTracking();
            }

            return await query
                .OrderBy(u => u.IsDeleted)
                .ThenByDescending(u => u.CreatedAt)
                .FirstOrDefaultAsync(cancellationToken);
        }

        public async Task<bool> IsUsernameTakenAsync(
            string username,
            CancellationToken cancellationToken = default)
        {
            var normalizedUsername = username.ToLowerInvariant();
            return await _context.Users
                .IgnoreQueryFilters()
                .AnyAsync(u => u.Username == normalizedUsername, cancellationToken);
        }

        public async Task<(List<User> Items, int TotalCount)> GetPagedUsersIncludingDeletedAsync(
            int pageNumber,
            int pageSize,
            CancellationToken cancellationToken = default)
        {
            var query = _context.Set<User>()
                .AsNoTracking()
                .Include(u => u.Department)
                    .ThenInclude(d => d.Faculty)
                        .ThenInclude(f => f.University)
                .IgnoreQueryFilters()
                .OrderByDescending(u => u.CreatedAt)
                .AsQueryable();

            var totalCount = await query.CountAsync(cancellationToken);

            var items = await query
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync(cancellationToken);

            return (items, totalCount);
        }
        public async Task LockUserForUpdateAsync(Guid userId, CancellationToken cancellationToken = default)
        {
            await _context.Database.ExecuteSqlInterpolatedAsync(
                $"SELECT 1 FROM \"Users\" WHERE \"Id\" = {userId} FOR UPDATE",
                cancellationToken);
        }
    }
}