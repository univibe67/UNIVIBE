using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniVibe.API.Hubs;
using Microsoft.AspNetCore.SignalR;
using UniVibe.Application.Common;
using UniVibe.Application.DTOs.Event.Requests;
using UniVibe.Application.DTOs.Event.Responses;
using UniVibe.Application.DTOs.Message.Requests;
using UniVibe.Application.DTOs.Message.Responses;
using UniVibe.Application.Interfaces;

namespace UniVibe.API.Controllers
{
    [Route("api/events")]
    [ApiController]
    [Authorize]
    public sealed class EventsController : ControllerBase
    {
        private readonly IEventService _eventService;
        private readonly IEventMessageService _eventMessageService;
        private readonly IHubContext<EventChatHub> _hubContext;

        public EventsController(IEventService eventService, IEventMessageService eventMessageService, IHubContext<EventChatHub> hubContext)
        {
            _eventService = eventService;
            _eventMessageService = eventMessageService;
            _hubContext = hubContext;
        }

        [HttpGet]
        public async Task<IActionResult> GetAllEvents([FromQuery] GetAllEventsRequest request, CancellationToken cancellationToken)
        {
            var currentUserId = User.GetUserId();
            var isAdmin = User.IsInRole("Admin");

            var pagedEvents = await _eventService.GetAllEventsAsync(request, currentUserId, isAdmin, cancellationToken);
            return Ok(ApiResponse<PaginatedResult<EventDetailResponse>>.Success(pagedEvents));
        }

        [HttpPost]
        public async Task<IActionResult> CreateEvent([FromForm] CreateEventRequest request, CancellationToken cancellationToken)
        {
            var userId = User.GetUserId();
            var message = await _eventService.CreateEventAsync(request, userId, cancellationToken);

            return Ok(ApiResponse<string>.Success(message));
        }

        [HttpGet("active/me")]
        public async Task<IActionResult> GetMyAllEvents(CancellationToken cancellationToken)
        {
            var userId = User.GetUserId();
            var myEvent = await _eventService.GetMyAllEventsAsync(userId, cancellationToken);

            return Ok(ApiResponse<List<EventDetailResponse>>.Success(myEvent));
        }

        [HttpGet("joined/me")]
        public async Task<IActionResult> GetMyJoinedEvents(CancellationToken cancellationToken)
        {
            var userId = User.GetUserId();
            var joinedEvents = await _eventService.GetMyJoinedEventsAsync(userId, cancellationToken);

            return Ok(ApiResponse<List<EventDetailResponse>>.Success(joinedEvents));
        }

        [HttpGet("statistics")]
        public async Task<IActionResult> GetEventStatistics(CancellationToken cancellationToken)
        {
            var statistics = await _eventService.GetEventStatisticsAsync(cancellationToken);
            return Ok(ApiResponse<EventStatisticsResponse>.Success(statistics));
        }

        [HttpPatch("{id:guid}/cancel")]
        public async Task<IActionResult> CancelEvent(Guid id, [FromBody] CancelEventRequest request, CancellationToken cancellationToken)
        {
            var userId = User.GetUserId();
            var message = await _eventService.CancelEventAsync(id, userId, request, cancellationToken);

            return Ok(ApiResponse<string>.Success(message));
        }

        [HttpPost("{id:guid}/attendees")]
        public async Task<IActionResult> JoinEvent(Guid id, CancellationToken cancellationToken)
        {
            var userId = User.GetUserId();
            var message = await _eventService.JoinEventAsync(id, userId, cancellationToken);

            return Ok(ApiResponse<string>.Success(message));
        }

        [HttpGet("{id:guid}")]
        public async Task<IActionResult> GetEventById(Guid id, CancellationToken cancellationToken)
        {
            var currentUserId = User.GetUserId();
            var isAdmin = User.IsInRole("Admin");
            var eventData = await _eventService.GetEventByIdAsync(id, currentUserId, isAdmin, cancellationToken);

            return Ok(ApiResponse<EventDetailResponse>.Success(eventData));
        }

        [HttpGet("{id:guid}/participants")]
        public async Task<IActionResult> GetEventParticipants(Guid id, CancellationToken cancellationToken)
        {
            var currentUserId = User.GetUserId();
            var isAdmin = User.IsInRole("Admin");

            var participants = await _eventService.GetEventParticipantsAsync(
                id,
                currentUserId,
                isAdmin,
                cancellationToken);

            return Ok(ApiResponse<List<ParticipantResponse>>.Success(participants));
        }

        [HttpDelete("{id:guid}/attendees/me")]
        public async Task<IActionResult> LeaveEvent(Guid id, CancellationToken cancellationToken)
        {
            var userId = User.GetUserId();
            var message = await _eventService.LeaveEventAsync(id, userId, cancellationToken);

            return Ok(ApiResponse<string>.Success(message));
        }

        [HttpGet("{id:guid}/messages")]
        public async Task<IActionResult> GetEventMessages(
            Guid id,
            [FromQuery] int pageNumber = 1,
            [FromQuery] int pageSize = 20,
            CancellationToken cancellationToken = default)
        {
            var userId = User.GetUserId();
            var messages = await _eventMessageService.GetMessagesAsync(id, userId, pageNumber, pageSize, cancellationToken);

            return Ok(ApiResponse<List<EventMessageResponse>>.Success(messages));
        }

        [HttpPost("{id:guid}/messages")]
        public async Task<IActionResult> SendEventMessage(Guid id, [FromBody] SendMessageRequest request, CancellationToken cancellationToken)
        {
            var userId = User.GetUserId();
            var createdMessage = await _eventMessageService.SendMessageAsync(id, userId, request, cancellationToken);

            await _hubContext.Clients.Group(id.ToString())
                .SendAsync("ReceiveMessage", createdMessage, cancellationToken);

            return Ok(ApiResponse<EventMessageResponse>.Success(createdMessage));
        }
    }
}