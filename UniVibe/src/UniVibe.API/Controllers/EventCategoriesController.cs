using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniVibe.Application.Common;
using UniVibe.Application.DTOs.Event.Responses;
using UniVibe.Application.Interfaces;

namespace UniVibe.API.Controllers
{
    [Route("api/event-categories")]
    [ApiController]
    [Authorize]
    public sealed class EventCategoriesController : ControllerBase
    {
        private readonly IEventService _eventService;

        public EventCategoriesController(IEventService eventService)
        {
            _eventService = eventService;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll(CancellationToken cancellationToken = default)
        {
            var categories = await _eventService.GetCategoriesAsync(cancellationToken);
            return Ok(ApiResponse<List<EventCategoryResponse>>.Success(categories));
        }
    }
}