using Microsoft.EntityFrameworkCore;
using System.Linq.Expressions;
using UniVibe.Application.DTOs.Event.Responses;
using UniVibe.Application.Interfaces.Repositories;
using UniVibe.Domain.Entities;
using UniVibe.Domain.Enums;
using UniVibe.Infrastructure.Persistence.Context;

namespace UniVibe.Infrastructure.Repositories
{
    public class EventRepository : Repository<Event>, IEventRepository
    {
        public EventRepository(UniVibeDbContext context) : base(context) { }

        public async Task<(List<EventListResponse> Items, int TotalCount)> GetPagedEventResponsesAsync(
            int pageNumber,
            int pageSize,
            bool onlyActive = true,
            string? searchTerm = null,
            Guid? categoryId = null,
            EventStatus? status = null,
            CancellationToken cancellationToken = default)
        {
            pageNumber = pageNumber < 1 ? 1 : pageNumber;
            pageSize = Math.Clamp(pageSize, 1, 100);

            var filteredQuery = BuildFilteredEventsQuery(onlyActive, searchTerm, categoryId, status);
            var totalCount = await filteredQuery.CountAsync(cancellationToken);

            var items = await filteredQuery
                .OrderBy(e => e.EventDate)
                .ThenBy(e => e.Id)
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .Select(e => new EventListResponse
                {
                    Id = e.Id,
                    UserId = e.UserId,
                    Title = e.Title,
                    Location = e.Location,
                    EventDate = e.EventDate,
                    Status = e.Status,
                    CategoryName = e.Category != null ? e.Category.Name : string.Empty,
                    OrganizerName = e.User != null ? e.User.FirstName + " " + e.User.LastName : string.Empty,
                    ParticipantCount = e.Attendees.Count(a => !a.IsDeleted)
                })
                .ToListAsync(cancellationToken);

            return (items, totalCount);
        }

        public async Task<(List<Event> Items, int TotalCount)> GetPagedEventsAsync(
            int pageNumber,
            int pageSize,
            bool onlyActive = true,
            string? searchTerm = null,
            Guid? categoryId = null,
            EventStatus? status = null,
            CancellationToken cancellationToken = default)
        {
            pageNumber = pageNumber < 1 ? 1 : pageNumber;
            pageSize = Math.Clamp(pageSize, 1, 100);

            var filteredQuery = BuildFilteredEventsQuery(onlyActive, searchTerm, categoryId, status);
            var totalCount = await filteredQuery.CountAsync(cancellationToken);

            var items = await filteredQuery
                .Include(e => e.Category)
                .Include(e => e.Attendees.Where(a => !a.IsDeleted))
                .Include(e => e.User)
                    .ThenInclude(u => u.Department)
                .AsSplitQuery()
                .OrderBy(e => e.EventDate)
                .ThenBy(e => e.Id)
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync(cancellationToken);

            return (items, totalCount);
        }

        public async Task<List<Guid>> GetJoinedEventIdsByUserAsync(
            List<Guid> eventIds,
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            if (eventIds == null || eventIds.Count == 0)
                return new List<Guid>();

            return await _context.EventAttendees
                .AsNoTracking()
                .Where(a => eventIds.Contains(a.EventId) &&
                            a.UserId == userId &&
                            !a.IsDeleted)
                .Select(a => a.EventId)
                .Distinct()
                .ToListAsync(cancellationToken);
        }

        public async Task<Event?> GetEventWithDetailsByIdAsync(
            Guid eventId,
            bool trackChanges = false,
            CancellationToken cancellationToken = default)
        {
            var query = _context.Events
                .IgnoreQueryFilters()
                .Where(e => !e.IsDeleted)
                .Include(e => e.User)
                    .ThenInclude(u => u.Department)
                .Include(e => e.Category)
                .Include(e => e.Attendees.Where(a => !a.IsDeleted))
                .AsSplitQuery();

            if (!trackChanges)
            {
                query = query.AsNoTracking();
            }

            return await query.FirstOrDefaultAsync(e => e.Id == eventId, cancellationToken);
        }

        public async Task<List<Event>> GetAllEventsByUserIdAsync(
            Guid userId,
            int pageNumber = 1,
            int pageSize = 20,
            CancellationToken cancellationToken = default)
        {
            pageNumber = pageNumber < 1 ? 1 : pageNumber;
            pageSize = Math.Clamp(pageSize, 1, 100);

            var now = DateTime.UtcNow;
            const int activeOrPendingPriority = 0;
            const int pastOrClosedPriority = 1;

            return await _context.Events
                .AsNoTracking()
                .Include(e => e.Category)
                .Include(e => e.User)
                    .ThenInclude(u => u.Department)
                .AsSplitQuery()
                .Where(e => e.UserId == userId && !e.IsDeleted)
                .OrderBy(e =>
                    e.Status == EventStatus.Pending || (e.Status == EventStatus.Approved && e.EventDate > now)
                        ? activeOrPendingPriority
                        : pastOrClosedPriority)
                .ThenByDescending(e => e.EventDate)
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync(cancellationToken);
        }

        public async Task<List<Event>> GetEventsWithUsersByStatusAsync(
            EventStatus? status = null,
            CancellationToken cancellationToken = default)
        {
            var query = _context.Events
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Include(e => e.User)
                .Include(e => e.Attendees.Where(a => !a.IsDeleted))
                .Include(e => e.Category)
                .AsSplitQuery()
                .Where(e => !e.IsDeleted);

            if (status.HasValue)
            {
                query = query.Where(e => e.Status == status.Value);
            }

            return await query.OrderByDescending(e => e.CreatedAt).ToListAsync(cancellationToken);
        }

        public async Task<List<Event>> GetJoinedEventsByUserIdAsync(
            Guid userId,
            int pageNumber = 1,
            int pageSize = 20,
            CancellationToken cancellationToken = default)
        {
            pageNumber = pageNumber < 1 ? 1 : pageNumber;
            pageSize = Math.Clamp(pageSize, 1, 100);

            return await _context.Events
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Include(e => e.Category)
                .Include(e => e.User)
                    .ThenInclude(u => u.Department)
                .AsSplitQuery()
                .Where(e => !e.IsDeleted &&
                            e.IsActive &&
                            e.Attendees.Any(a => a.UserId == userId && !a.IsDeleted))
                .OrderByDescending(e => e.EventDate)
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync(cancellationToken);
        }

        public async Task<List<User>> GetParticipantsByEventIdAsync(
            Guid eventId,
            CancellationToken cancellationToken = default)
        {
            return await _context.EventAttendees
                .AsNoTracking()
                .Where(ea => ea.EventId == eventId && !ea.IsDeleted)
                .Select(ea => ea.User)
                .Where(u => u != null && u.IsActive && !u.IsDeleted)
                .Select(u => u!)
                .ToListAsync(cancellationToken);
        }

        public async Task<bool> IsUserJoinedEventAsync(
            Guid eventId,
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            return await _context.EventAttendees
                .AnyAsync(ea => ea.EventId == eventId && ea.UserId == userId && !ea.IsDeleted, cancellationToken);
        }

        public async Task AddAttendeeAsync(EventAttendee attendee, CancellationToken cancellationToken = default)
        {
            await _context.EventAttendees.AddAsync(attendee, cancellationToken);
        }

        public async Task<EventAttendee?> GetAttendeeAsync(
            Guid eventId,
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            return await _context.EventAttendees
                .FirstOrDefaultAsync(ea => ea.EventId == eventId && ea.UserId == userId && !ea.IsDeleted, cancellationToken);
        }

        public async Task<EventAttendee?> GetLastAttendeeIncludingDeletedAsync(
            Guid eventId,
            Guid userId,
            bool trackChanges = true,
            CancellationToken cancellationToken = default)
        {
            var query = _context.EventAttendees
                .IgnoreQueryFilters()
                .Where(ea => ea.EventId == eventId && ea.UserId == userId);

            if (!trackChanges)
            {
                query = query.AsNoTracking();
            }

            return await query
                .OrderByDescending(ea => ea.UpdatedAt ?? ea.JoinedAt ?? ea.CreatedAt)
                .FirstOrDefaultAsync(cancellationToken);
        }

        public async Task<int> CountAsync(
            Expression<Func<Event, bool>> predicate,
            CancellationToken cancellationToken = default)
        {
            return await _context.Events.Where(predicate).CountAsync(cancellationToken);
        }

        public void RemoveAttendee(EventAttendee attendee)
        {
            attendee.IsDeleted = true;
            attendee.IsActive = false;
            attendee.UpdatedAt = DateTime.UtcNow;
            _context.EventAttendees.Update(attendee);
        }

        public async Task RemoveAttendeesByUserIdAsync(
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            var now = DateTime.UtcNow;

            await _context.EventAttendees
                .Where(ea => ea.UserId == userId && !ea.IsDeleted)
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(ea => ea.IsDeleted, true)
                    .SetProperty(ea => ea.IsActive, false)
                    .SetProperty(ea => ea.UpdatedAt, now),
                    cancellationToken);
        }

        public async Task LockEventForUpdateAsync(Guid eventId, CancellationToken cancellationToken = default)
        {
            await _context.Database.ExecuteSqlInterpolatedAsync(
                $"SELECT 1 FROM \"Events\" WHERE \"Id\" = {eventId} FOR UPDATE",
                cancellationToken);
        }

        public async Task<int> GetActiveAttendeeCountAsync(
            Guid eventId,
            CancellationToken cancellationToken = default)
        {
            return await _context.EventAttendees
                .AsNoTracking()
                .CountAsync(ea => ea.EventId == eventId && !ea.IsDeleted, cancellationToken);
        }

        private IQueryable<Event> BuildFilteredEventsQuery(
            bool onlyActive,
            string? searchTerm,
            Guid? categoryId,
            EventStatus? status)
        {
            var now = DateTime.UtcNow;

            var query = _context.Events
                .IgnoreQueryFilters()
                .AsNoTracking()
                .Where(e => !e.IsDeleted);

            if (status.HasValue)
            {
                query = query.Where(e => e.Status == status.Value);

                if (onlyActive)
                {
                    query = query.Where(e => e.IsActive && e.EventDate > now);
                }
            }
            else if (onlyActive)
            {
                query = query.Where(e => e.IsActive &&
                                         e.EventDate > now &&
                                         e.Status == EventStatus.Approved);
            }

            if (categoryId.HasValue && categoryId != Guid.Empty)
            {
                query = query.Where(e => e.CategoryId == categoryId.Value);
            }

            if (!string.IsNullOrWhiteSpace(searchTerm))
            {
                var sanitized = searchTerm.Trim()
                    .Replace("\\", "\\\\")
                    .Replace("%", "\\%")
                    .Replace("_", "\\_");

                var pattern = $"%{sanitized}%";
                query = query.Where(e => EF.Functions.ILike(e.Title, pattern) ||
                                         (e.Description != null && EF.Functions.ILike(e.Description, pattern)));
            }

            return query;
        }
         public async Task<(List<EventDetailResponse> Items, int TotalCount)> GetPagedEventDetailResponsesAsync(
            int pageNumber,
            int pageSize,
            Guid currentUserId,
            bool onlyActive = true,
            string? searchTerm = null,
            Guid? categoryId = null,
            EventStatus? status = null,
            CancellationToken cancellationToken = default)
        {
            pageNumber = pageNumber < 1 ? 1 : pageNumber;
            pageSize = Math.Clamp(pageSize, 1, 100);

            var filteredQuery = BuildFilteredEventsQuery(onlyActive, searchTerm, categoryId, status);
            var totalCount = await filteredQuery.CountAsync(cancellationToken);

            var items = await filteredQuery
                .OrderBy(e => e.EventDate)
                .ThenBy(e => e.Id)
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .Select(e => new EventDetailResponse
                {
                    Id = e.Id,
                    UserId = e.UserId,
                    Title = e.Title,
                    Description = e.Description ?? string.Empty,
                    EventDate = e.EventDate,
                    CategoryId = e.CategoryId,
                    Location = e.Location ?? string.Empty,
                    ImageUrl = e.ImageUrl,
                    CategoryName = e.Category != null ? e.Category.Name : string.Empty,
                    CreatorName = e.User != null ? e.User.FirstName + " " + e.User.LastName : string.Empty,
                    Department = e.User != null && e.User.Department != null ? e.User.Department.Name : null,
                    Grade = e.User != null ? e.User.Grade : null,
                    IsCreator = e.UserId == currentUserId,
                    IsJoined = e.Attendees.Any(a => a.UserId == currentUserId && !a.IsDeleted),
                    RejectionReason = e.RejectionReason,
                    IsDeleted = e.IsDeleted,
                    Status = e.Status,
                    CancellationReason = e.CancellationReason,
                    ParticipantCount = e.Attendees.Count(a => !a.IsDeleted),
                    MinGrade = e.MinGrade.HasValue ? (GradeLevel?)e.MinGrade.Value : null,
                    MaxGrade = e.MaxGrade.HasValue ? (GradeLevel?)e.MaxGrade.Value : null,
                    Capacity = e.Capacity,
                    TargetFaculty = e.TargetFaculty,
                    TargetDepartment = e.TargetDepartment
                })
                .ToListAsync(cancellationToken);

            return (items, totalCount);
        }
    }
}