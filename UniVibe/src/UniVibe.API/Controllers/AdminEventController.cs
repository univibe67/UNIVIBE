using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Localization;
using UniVibe.Application.Common;
using UniVibe.Application.DTOs.Event.Requests;
using UniVibe.Application.DTOs.Event.Responses;
using UniVibe.Application.Exceptions;
using UniVibe.Application.Interfaces;

namespace UniVibe.API.Controllers
{
    [Route("api/admin/events")]
    [ApiController]
    [Authorize(Roles = "Admin")]
    public sealed class AdminEventController : ControllerBase
    {
        private readonly IAdminEventService _adminEventService;
        private readonly IStringLocalizer<SharedResources> _localizer;

        public AdminEventController(
            IAdminEventService adminEventService,
            IStringLocalizer<SharedResources> localizer)
        {
            _adminEventService = adminEventService;
            _localizer = localizer;
        }

        [HttpGet("pending")]
        public async Task<IActionResult> GetPendingEvents(
            [FromQuery] int pageNumber = 1,
            [FromQuery] int pageSize = 10,
            CancellationToken cancellationToken = default)
        {
            var events = await _adminEventService.GetPendingEventsAsync(pageNumber, pageSize, cancellationToken);
            return Ok(ApiResponse<PaginatedResult<EventListResponse>>.Success(events));
        }

        [HttpGet]
        public async Task<IActionResult> GetAllEvents(
            [FromQuery] int pageNumber = 1,
            [FromQuery] int pageSize = 10,
            CancellationToken cancellationToken = default)
        {
            var events = await _adminEventService.GetAllEventsAsync(pageNumber, pageSize, cancellationToken);
            return Ok(ApiResponse<PaginatedResult<EventListResponse>>.Success(events));
        }

        [HttpGet("{id:guid}")]
        public async Task<IActionResult> GetEventDetails(
            Guid id,
            CancellationToken cancellationToken = default)
        {
            var eventDetails = await _adminEventService.GetEventDetailsByIdAsync(id, cancellationToken);
            return Ok(ApiResponse<EventDetailResponse>.Success(eventDetails));
        }

        [HttpPatch("{id:guid}/approval")]
        public async Task<IActionResult> ApproveEvent(
            Guid id,
            CancellationToken cancellationToken = default)
        {
            var message = await _adminEventService.ApproveEventAsync(id, cancellationToken);
            return Ok(ApiResponse<string>.Success(message));
        }

        [HttpPatch("{id:guid}/rejection")]
        public async Task<IActionResult> RejectEvent(
            Guid id,
            [FromBody] RejectEventRequest? request,
            CancellationToken cancellationToken = default)
        {
            if (request is null)
                throw new BadRequestException(_localizer["Admin_Event_RejectBodyRequired"].Value);

            var message = await _adminEventService.RejectEventAsync(id, request.Reason, cancellationToken);
            return Ok(ApiResponse<string>.Success(message));
        }
    }
}