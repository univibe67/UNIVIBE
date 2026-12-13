using UniVibe.Application.DTOs.Feedback.Request;
using UniVibe.Application.DTOs.Feedback.Response;

namespace UniVibe.Application.Interfaces
{
    public interface IFeedbackService
    {
        Task<List<FeedbackResponseDto>> GetAllFeedbacksAsync(
            CancellationToken cancellationToken = default);

        Task<string> CreateFeedbackAsync(
            Guid userId,
            CreateFeedbackDto dto,
            CancellationToken cancellationToken = default);

        Task<string> ResolveFeedbackAsync(
            Guid feedbackId,
            CancellationToken cancellationToken = default);
    }
}