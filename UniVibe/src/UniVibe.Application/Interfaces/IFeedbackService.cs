using UniVibe.Application.DTOs.Feedback.Request;
using UniVibe.Application.DTOs.Feedback.Response;

namespace UniVibe.Application.Interfaces
{
    public interface IFeedbackService
    {
        Task<List<FeedbackResponse>> GetAllFeedbacksAsync(
            CancellationToken cancellationToken = default);

        Task<string> CreateFeedbackAsync(
            Guid userId,
            CreateFeedbackRequest dto,
            CancellationToken cancellationToken = default);

        Task<string> ResolveFeedbackAsync(
            Guid feedbackId,
            CancellationToken cancellationToken = default);
    }
}