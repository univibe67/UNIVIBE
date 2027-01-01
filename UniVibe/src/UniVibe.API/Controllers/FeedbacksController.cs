using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniVibe.Application.Common;
using UniVibe.Application.DTOs.Feedback.Request;
using UniVibe.Application.DTOs.Feedback.Response;
using UniVibe.Application.Interfaces;

namespace UniVibe.API.Controllers
{
    [Route("api/feedbacks")]
    [ApiController]
    [Authorize]
    public sealed class FeedbacksController : ControllerBase
    {
        private readonly IFeedbackService _feedbackService;

        public FeedbacksController(IFeedbackService feedbackService)
        {
            _feedbackService = feedbackService;
        }

        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] CreateFeedbackRequest dto,
            CancellationToken cancellationToken = default)
        {
            var userId = User.GetUserId();

            var message = await _feedbackService.CreateFeedbackAsync(userId, dto, cancellationToken);
            return Ok(ApiResponse<string>.Success(message));
        }

        [HttpGet]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetAll(CancellationToken cancellationToken = default)
        {
            var feedbacks = await _feedbackService.GetAllFeedbacksAsync(cancellationToken);
            return Ok(ApiResponse<List<FeedbackResponse>>.Success(feedbacks));
        }

        [HttpPatch("{id:guid}/resolution")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Resolve(
            Guid id,
            CancellationToken cancellationToken = default)
        {
            var message = await _feedbackService.ResolveFeedbackAsync(id, cancellationToken);
            return Ok(ApiResponse<string>.Success(message));
        }
    }
}