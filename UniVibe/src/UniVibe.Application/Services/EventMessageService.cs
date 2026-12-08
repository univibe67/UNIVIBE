using AutoMapper;
using FluentValidation;
using Microsoft.Extensions.Localization;
using UniVibe.Application.Common;
using UniVibe.Application.DTOs.Message.Requests;
using UniVibe.Application.DTOs.Message.Responses;
using UniVibe.Application.Exceptions;
using UniVibe.Application.Interfaces;
using UniVibe.Application.Interfaces.Repositories;
using UniVibe.Domain.Entities;
using UniVibe.Domain.Enums;

namespace UniVibe.Application.Services
{
    public sealed class EventMessageService : IEventMessageService
    {
        private readonly IEventMessageRepository _eventMessageRepository;
        private readonly IEventRepository _eventRepository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;
        private readonly IStringLocalizer<SharedResources> _localizer;
        private readonly IValidator<SendMessageRequest> _sendMessageValidator;

        public EventMessageService(
            IEventMessageRepository eventMessageRepository,
            IEventRepository eventRepository,
            IUnitOfWork unitOfWork,
            IMapper mapper,
            IStringLocalizer<SharedResources> localizer,
            IValidator<SendMessageRequest> sendMessageValidator)
        {
            _eventMessageRepository = eventMessageRepository;
            _eventRepository = eventRepository;
            _unitOfWork = unitOfWork;
            _mapper = mapper;
            _localizer = localizer;
            _sendMessageValidator = sendMessageValidator;
        }

        public async Task<EventMessageResponse> SendMessageAsync(
            Guid eventId,
            Guid userId,
            SendMessageRequest request,
            CancellationToken cancellationToken = default)
        {
            await _sendMessageValidator.ValidateAndThrowCustomAsync(request);

            var eventEntity = await _eventRepository.FirstOrDefaultAsync(
                e => e.Id == eventId && !e.IsDeleted,
                cancellationToken: cancellationToken);

            if (eventEntity == null)
                throw new NotFoundException(_localizer["Event_NotFound"].Value);

            bool isCreator = (eventEntity.UserId == userId);
            bool isAttendee = await _eventRepository.IsUserJoinedEventAsync(
                eventId,
                userId,
                cancellationToken: cancellationToken);

            if (!isCreator && !isAttendee)
            {
                throw new ForbiddenException(_localizer["Event_ChatAccessDenied"].Value);
            }

            if (eventEntity.Status != EventStatus.Approved || !eventEntity.IsActive)
            {
                throw new BadRequestException(_localizer["Event_ChatNotAvailable"].Value);
            }

            var eventEndTime = eventEntity.EventDate.AddHours(3);
            if (DateTime.UtcNow >= eventEndTime)
            {
                throw new BadRequestException(_localizer["Event_ChatEnded"]?.Value ?? _localizer["Event_ChatNotAvailable"].Value);
            }

            var lastMessage = await _eventMessageRepository.GetLastMessageByEventIdAsync(
                eventId,
                userId,
                cancellationToken: cancellationToken);

            if (lastMessage != null)
            {
                var timePassed = DateTime.UtcNow - lastMessage.CreatedAt;
                if (timePassed.TotalSeconds < 30)
                {
                    throw new BadRequestException(_localizer["Event_RateLimit_TooFast"]?.Value ?? "Çok hızlı mesaj gönderiyorsunuz. Lütfen biraz bekleyin.");
                }
            }

            var message = new EventMessage
            {
                EventId = eventId,
                UserId = userId,
                Content = request.Content.Trim()
            };

            await _eventMessageRepository.AddAsync(message, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            var savedMessageWithUser = await _eventMessageRepository.GetByIdWithUserAsync(
                message.Id,
                cancellationToken: cancellationToken);

            var response = _mapper.Map<EventMessageResponse>(savedMessageWithUser);

            return response;
        }

        public async Task<List<EventMessageResponse>> GetMessagesAsync(
            Guid eventId,
            Guid userId,
            int pageNumber,
            int pageSize,
            CancellationToken cancellationToken = default)
        {
            if (pageNumber < 1) pageNumber = 1;
            if (pageSize < 1) pageSize = 20;
            if (pageSize > 100) pageSize = 100;

            var eventEntity = await _eventRepository.FirstOrDefaultAsync(
                e => e.Id == eventId && !e.IsDeleted,
                cancellationToken: cancellationToken);

            if (eventEntity == null)
                throw new NotFoundException(_localizer["Event_NotFound"].Value);

            bool isCreator = (eventEntity.UserId == userId);
            bool isAttendee = await _eventRepository.IsUserJoinedEventAsync(
                eventId,
                userId,
                cancellationToken: cancellationToken);

            if (!isCreator && !isAttendee)
            {
                throw new ForbiddenException(_localizer["Event_ChatAccessDenied"].Value);
            }

            var messages = await _eventMessageRepository.GetMessagesByEventIdAsync(
                eventId,
                pageNumber,
                pageSize,
                cancellationToken: cancellationToken);

            return _mapper.Map<List<EventMessageResponse>>(messages);
        }
    }
}