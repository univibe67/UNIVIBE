using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using UniVibe.Application.Common;
using UniVibe.Application.DTOs.Message.Requests;
using UniVibe.Application.Interfaces;
using UniVibe.Application.Interfaces.Repositories;
using UniVibe.Domain.Enums;

namespace UniVibe.API.Hubs
{
    [Authorize]
    public sealed class EventChatHub : Hub
    {
        private readonly IEventMessageService _eventMessageService;
        private readonly IEventRepository _eventRepository;

        public EventChatHub(
            IEventMessageService eventMessageService,
            IEventRepository eventRepository)
        {
            _eventMessageService = eventMessageService;
            _eventRepository = eventRepository;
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
            catch (Exception ex)
            {
                await Clients.Caller.SendAsync("OnError", ex.Message, cancellationToken);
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