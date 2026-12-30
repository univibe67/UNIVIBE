using UniVibe.Application.Common;
using UniVibe.Application.DTOs.Event.Requests;
using UniVibe.Application.DTOs.Event.Responses;

namespace UniVibe.Application.Interfaces
{
    public interface IEventService
    {
        Task<PaginatedResult<EventDetailResponse>> GetAllEventsAsync(
            GetAllEventsRequest request,
            Guid currentUserId,
            bool isAdmin = false,
            CancellationToken cancellationToken = default);

        Task<string> CreateEventAsync(
            CreateEventRequest request,
            Guid userId,
            CancellationToken cancellationToken = default);

        Task<List<EventCategoryResponse>> GetCategoriesAsync(
            CancellationToken cancellationToken = default);

        Task<EventDetailResponse> GetEventByIdAsync(
            Guid eventId,
            Guid currentUserId,
            bool isAdmin = false,
            CancellationToken cancellationToken = default);

        Task<List<EventDetailResponse>> GetMyAllEventsAsync(
            Guid userId,
            CancellationToken cancellationToken = default);

        Task<List<EventDetailResponse>> GetMyJoinedEventsAsync(
            Guid userId,
            CancellationToken cancellationToken = default);

        Task<string> JoinEventAsync(
            Guid eventId,
            Guid userId,
            CancellationToken cancellationToken = default);

        Task<string> CancelEventAsync(
            Guid eventId,
            Guid userId,
            CancelEventRequest request,
            CancellationToken cancellationToken = default);

        Task<List<ParticipantResponse>> GetEventParticipantsAsync(
            Guid eventId,
            Guid currentUserId,
            bool isAdmin = false,
            CancellationToken cancellationToken = default);

        Task<string> LeaveEventAsync(
            Guid eventId,
            Guid userId,
            CancellationToken cancellationToken = default);

        Task<EventStatisticsResponse> GetEventStatisticsAsync(
            CancellationToken cancellationToken = default);
    }
}