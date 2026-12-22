using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using UniVibe.Application.Common;
using UniVibe.Application.DTOs.Message.Requests;
using UniVibe.Application.Exceptions;
using UniVibe.Application.Interfaces;
using UniVibe.Application.Interfaces.Repositories;
using UniVibe.Domain.Enums;

namespace UniVibe.API.Hubs
{
    [Authorize]
    public sealed class EventChatHub : Hub
    {
        private const string GenericSendErrorMessage = "Mesaj gönderilirken beklenmeyen bir hata oluştu.";

        private readonly IEventMessageService _eventMessageService;
        private readonly IEventRepository _eventRepository;
        private readonly ILogger<EventChatHub> _logger;

        public EventChatHub(
            IEventMessageService eventMessageService,
            IEventRepository eventRepository,
            ILogger<EventChatHub> logger)
        {
            _eventMessageService = eventMessageService;
            _eventRepository = eventRepository;
            _logger = logger;
        }

        public async Task JoinEventGroup(string eventId)
        {
            var cancellationToken = Context.ConnectionAborted;
            var userId = GetCurrentUserIdOrThrow();

            if (!Guid.TryParse(eventId, out var parsedEventId))
            {
                throw new HubException("Geçersiz etkinlik ID formatı.");
            }

            var evnt = await _eventRepository.FirstOrDefaultAsync(
                e => e.Id == parsedEventId && !e.IsDeleted,
                cancellationToken: cancellationToken);

            if (evnt == null)
            {
                throw new HubException("Etkinlik bulunamadı.");
            }

            if (evnt.Status != EventStatus.Approved || !evnt.IsActive)
            {
                throw new HubException("Sadece aktif ve onaylı etkinliklerin sohbet odasına katılabilirsiniz.");
            }

            bool isOrganizer = evnt.UserId == userId;
            bool isParticipant = await _eventRepository.IsUserJoinedEventAsync(
                parsedEventId,
                userId,
                cancellationToken: cancellationToken);

            if (!isOrganizer && !isParticipant)
            {
                throw new HubException("Bu etkinliğin sohbet odasına katılma yetkiniz yok.");
            }

            await Groups.AddToGroupAsync(Context.ConnectionId, parsedEventId.ToString(), cancellationToken);
        }

        public async Task LeaveEventGroup(string eventId)
        {
            var cancellationToken = Context.ConnectionAborted;
            var groupName = Guid.TryParse(eventId, out var parsedEventId)
                ? parsedEventId.ToString()
                : eventId;

            if (!string.IsNullOrWhiteSpace(groupName))
            {
                await Groups.RemoveFromGroupAsync(Context.ConnectionId, groupName, cancellationToken);
            }
        }

        public async Task SendMessage(string eventId, string content)
        {
            var cancellationToken = Context.ConnectionAborted;

            try
            {
                var userId = GetCurrentUserIdOrThrow();

                if (!Guid.TryParse(eventId, out var parsedEventId))
                {
                    await Clients.Caller.SendAsync("OnError", "Geçersiz etkinlik ID formatı.", cancellationToken);
                    return;
                }

                var request = new SendMessageRequest(content);

                var createdMessage = await _eventMessageService.SendMessageAsync(
                    parsedEventId,
                    userId,
                    request,
                    cancellationToken);

                await Clients.Group(parsedEventId.ToString())
                    .SendAsync("ReceiveMessage", createdMessage, cancellationToken);
            }
            catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
            {
                throw;
            }
            catch (BadRequestException ex)
            {
                await Clients.Caller.SendAsync("OnError", ex.Message, cancellationToken);
            }
            catch (ForbiddenException ex)
            {
                await Clients.Caller.SendAsync("OnError", ex.Message, cancellationToken);
            }
            catch (NotFoundException ex)
            {
                await Clients.Caller.SendAsync("OnError", ex.Message, cancellationToken);
            }
            catch (ConflictException ex)
            {
                await Clients.Caller.SendAsync("OnError", ex.Message, cancellationToken);
            }
            catch (UnauthorizedAccessException ex)
            {
                await Clients.Caller.SendAsync("OnError", ex.Message, cancellationToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(
                    ex,
                    "EventChatHub.SendMessage sırasında beklenmeyen hata oluştu. ConnectionId: {ConnectionId}, EventId: {EventId}",
                    Context.ConnectionId,
                    eventId);

                await Clients.Caller.SendAsync("OnError", GenericSendErrorMessage, cancellationToken);
            }
        }

        private Guid GetCurrentUserIdOrThrow()
        {
            if (Context.User == null)
                throw new HubException("Yetkilendirme hatası: Kullanıcı kimliği bulunamadı.");

            try
            {
                return Context.User.GetUserId();
            }
            catch (UnauthorizedAccessException ex)
            {
                throw new HubException(ex.Message);
            }
        }
    }
}