using AutoMapper;
using FluentValidation;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using System.Globalization;
using UniVibe.Application.Common;
using UniVibe.Application.DTOs.Event.Requests;
using UniVibe.Application.DTOs.Event.Responses;
using UniVibe.Application.Exceptions;
using UniVibe.Application.Interfaces;
using UniVibe.Application.Interfaces.Repositories;
using UniVibe.Domain.Entities;
using UniVibe.Domain.Enums;

namespace UniVibe.Application.Services
{
    public sealed class EventService : IEventService
    {
        private readonly IEventRepository _eventRepository;
        private readonly IUserRepository _userRepository;
        private readonly IEventCategoryRepository _categoryRepository;
        private readonly IImageService _imageService;
        private readonly IEmailService _emailService;
        private readonly ILogger<EventService> _logger;
        private readonly IMapper _mapper;
        private readonly IUnitOfWork _unitOfWork;
        private readonly IStringLocalizer<SharedResources> _localizer;
        private readonly IValidator<CreateEventRequest> _CreateEventRequestValidator;
        private readonly IValidator<GetAllEventsRequest> _getAllEventsValidator;
        private readonly IValidator<CancelEventRequest> _cancelEventValidator;
        private readonly IEventCancellationJob _eventCancellationJob;

        public EventService(
            IEventRepository eventRepository,
            IEventCategoryRepository categoryRepository,
            IImageService imageService,
            IMapper mapper,
            IUnitOfWork unitOfWork,
            IStringLocalizer<SharedResources> localizer,
            IValidator<CreateEventRequest> CreateEventRequestValidator,
            IValidator<GetAllEventsRequest> getAllEventsValidator,
            IUserRepository userRepository,
            IValidator<CancelEventRequest> cancelEventValidator,
            IEmailService emailService,
            ILogger<EventService> logger,
            IEventCancellationJob eventCancellationJob)
        {
            _eventRepository = eventRepository;
            _categoryRepository = categoryRepository;
            _imageService = imageService;
            _mapper = mapper;
            _unitOfWork = unitOfWork;
            _localizer = localizer;
            _CreateEventRequestValidator = CreateEventRequestValidator;
            _getAllEventsValidator = getAllEventsValidator;
            _userRepository = userRepository;
            _cancelEventValidator = cancelEventValidator;
            _emailService = emailService;
            _logger = logger;
            _eventCancellationJob = eventCancellationJob;
        }

        public async Task<string> CreateEventAsync(
            CreateEventRequest request,
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            await _CreateEventRequestValidator.ValidateAndThrowCustomAsync(request);

            var categoryExists = await _categoryRepository.AnyAsync(
                c => c.Id == request.CategoryId,
                cancellationToken: cancellationToken);

            if (!categoryExists)
                throw new NotFoundException(_localizer["Event_CategoryNotFound"].Value);

            string? imageUrl = null;
            string? imagePublicId = null;
            if (request.ImageFile != null)
            {
                var uploadResult = await _imageService.UploadImageAsync(request.ImageFile, "Events", cancellationToken);
                imageUrl = uploadResult.Url;
                imagePublicId = uploadResult.PublicId;
            }

            try
            {
                await _unitOfWork.ExecuteInTransactionAsync(async ct =>
                {
                    await _userRepository.LockUserForUpdateAsync(userId, ct);

                    var now = DateTime.UtcNow;
                    var userActiveEvents = await _eventRepository.GetAllAsync(
                        e => e.UserId == userId &&
                             e.EventDate > now &&
                             !e.IsDeleted &&
                             e.Status != EventStatus.Cancelled &&
                             e.Status != EventStatus.Rejected,
                        cancellationToken: ct);

                    if (userActiveEvents.Count >= 2)
                        throw new ConflictException(_localizer["Event_MaxActiveEventsReached"]?.Value ?? _localizer["Event_HasActiveEvent"].Value);

                    var hasConflictingEvent = userActiveEvents.Any(e =>
                        Math.Abs((e.EventDate - request.EventDate).TotalHours) < 1);

                    if (hasConflictingEvent)
                        throw new ConflictException(_localizer["Event_TimeConflict"]?.Value ?? "Mevcut etkinliğinizle aranızda en az 1 saat fark olmalıdır.");

                    var newEvent = _mapper.Map<Event>(request);
                    newEvent.UserId = userId;
                    newEvent.ImageUrl = imageUrl;
                    newEvent.ImagePublicId = imagePublicId;

                    await _eventRepository.AddAsync(newEvent, ct);
                    await _unitOfWork.SaveChangesAsync(ct);
                }, cancellationToken);
            }
            catch
            {
                if (!string.IsNullOrEmpty(imagePublicId))
                {
                    try
                    {
                        await _imageService.DeleteImageAsync(imagePublicId, CancellationToken.None);
                    }
                    catch (Exception deleteEx)
                    {
                        _logger.LogWarning(deleteEx, "Oluşturulamayan etkinliğin görseli silinemedi. PublicId: {PublicId}", imagePublicId);
                    }
                }

                throw;
            }

            return _localizer["Res_Event_Created"].Value;
        }

        public async Task<PaginatedResult<EventDetailResponse>> GetAllEventsAsync(
            GetAllEventsRequest request,
            Guid currentUserId,
            bool isAdmin = false,
            CancellationToken cancellationToken = default)
        {
            await _getAllEventsValidator.ValidateAndThrowCustomAsync(request);

            var statusFilter = isAdmin ? request.Status : EventStatus.Approved;

            var (items, totalCount) = await _eventRepository.GetPagedEventsAsync(
                request.PageNumber,
                request.PageSize,
                request.OnlyActive,
                request.SearchTerm,
                request.CategoryId,
                statusFilter,
                cancellationToken);

            var eventDetailResponses = _mapper.Map<List<EventDetailResponse>>(items);

            var eventIds = items.Select(i => i.Id).ToList();

            var joinedEventIds = await _eventRepository.GetJoinedEventIdsByUserAsync(eventIds, currentUserId, cancellationToken);

            var joinedEventIdSet = joinedEventIds.ToHashSet();

            var itemDict = items.ToDictionary(i => i.Id);

            foreach (var response in eventDetailResponses)
            {
                if (itemDict.TryGetValue(response.Id, out var original))
                {
                    response.IsCreator = (original.UserId == currentUserId);
                    response.IsJoined = joinedEventIdSet.Contains(original.Id);
                }
            }

            eventDetailResponses.MapListWithLocalization(items, _localizer);

            return new PaginatedResult<EventDetailResponse>
            {
                Items = eventDetailResponses,
                TotalCount = totalCount,
                PageNumber = request.PageNumber,
                PageSize = request.PageSize
            };
        }

        public async Task<List<EventCategoryResponse>> GetCategoriesAsync(CancellationToken cancellationToken = default)
        {
            var categories = await _categoryRepository.GetAllAsync(cancellationToken: cancellationToken);

            return categories.Select(c => new EventCategoryResponse
            {
                Id = c.Id,
                Name = _localizer[c.Name].Value
            }).ToList();
        }

        public async Task<EventDetailResponse> GetEventByIdAsync(
            Guid eventId,
            Guid currentUserId,
            bool isAdmin = false,
            CancellationToken cancellationToken = default)
        {
            var eventEntity = await _eventRepository.GetEventWithDetailsByIdAsync(eventId, cancellationToken: cancellationToken);

            if (eventEntity == null || eventEntity.IsDeleted)
                throw new NotFoundException(_localizer["Event_NotFound"].Value);

            var isCreator = eventEntity.UserId == currentUserId;
            var isJoined = await _eventRepository.IsUserJoinedEventAsync(eventId, currentUserId, cancellationToken);

            if (eventEntity.Status != EventStatus.Approved &&
                !isCreator &&
                !isJoined &&
                !isAdmin)
            {
                throw new NotFoundException(_localizer["Event_NotFound"].Value);
            }

            var eventDetailResponse = _mapper.Map<EventDetailResponse>(eventEntity);

            if (eventEntity.User != null)
            {
                eventDetailResponse.CreatorName = $"{eventEntity.User.FirstName} {eventEntity.User.LastName}";
                eventDetailResponse.Department = eventEntity.User.Department?.Name;
                eventDetailResponse.Grade = eventEntity.User.Grade;
            }

            eventDetailResponse.MapWithLocalization(eventEntity, _localizer);

            eventDetailResponse.IsCreator = isCreator;
            eventDetailResponse.IsJoined = isJoined;

            return eventDetailResponse;
        }

        public async Task<List<EventDetailResponse>> GetMyAllEventsAsync(
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            var myEvents = await _eventRepository.GetAllEventsByUserIdAsync(
                userId,
                cancellationToken: cancellationToken);

            if (myEvents == null || myEvents.Count == 0)
                return new List<EventDetailResponse>();

            var eventDetailResponses = _mapper.Map<List<EventDetailResponse>>(myEvents);

            for (var i = 0; i < myEvents.Count; i++)
            {
                var eventEntity = myEvents[i];
                var response = eventDetailResponses[i];

                if (eventEntity.User != null)
                {
                    response.CreatorName = $"{eventEntity.User.FirstName} {eventEntity.User.LastName}";
                    response.Department = eventEntity.User.Department?.Name;
                    response.Grade = eventEntity.User.Grade;
                }

                response.MapWithLocalization(eventEntity, _localizer);
                response.IsCreator = true;
            }

            return eventDetailResponses;
        }

        public async Task<List<EventDetailResponse>> GetMyJoinedEventsAsync(
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            var events = await _eventRepository.GetJoinedEventsByUserIdAsync(
                userId,
                cancellationToken: cancellationToken);

            if (events == null || !events.Any())
                return new List<EventDetailResponse>();

            var eventDetailResponses = _mapper.Map<List<EventDetailResponse>>(events);

            for (int i = 0; i < events.Count; i++)
            {
                var eventEntity = events[i];
                var response = eventDetailResponses[i];

                response.IsCreator = (eventEntity.UserId == userId);
                response.IsJoined = true;
            }

            eventDetailResponses.MapListWithLocalization(events, _localizer);
            return eventDetailResponses;
        }

        public async Task<string> JoinEventAsync(
            Guid eventId,
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            var userWithDept = await _userRepository.GetUserWithDetailsByIdAsync(userId, cancellationToken);
            if (userWithDept == null)
                throw new NotFoundException(_localizer["User_NotFound"].Value);

            await _unitOfWork.ExecuteInTransactionAsync(async ct =>
            {
                await _eventRepository.LockEventForUpdateAsync(eventId, ct);

                var eventEntity = await _eventRepository.FirstOrDefaultAsync(
                    e => e.Id == eventId && !e.IsDeleted,
                    cancellationToken: ct);

                if (eventEntity == null)
                    throw new NotFoundException(_localizer["Event_NotFound"].Value);

                if (!eventEntity.IsActive)
                    throw new BadRequestException(_localizer["Event_NotActive"]?.Value ?? "Bu etkinlik aktif değil.");

                if (eventEntity.Status != EventStatus.Approved)
                    throw new BadRequestException(_localizer["Event_NotApproved"].Value);

                var now = DateTime.UtcNow;

                if (eventEntity.EventDate <= now)
                    throw new BadRequestException(_localizer["Event_PastDate"].Value);

                if (eventEntity.UserId == userId)
                    throw new BadRequestException(_localizer["Event_CannotJoinOwnEvent"].Value);

                if (!string.IsNullOrWhiteSpace(eventEntity.TargetFaculty) &&
                    !EqualsTurkishIgnoreCase(userWithDept.Department?.Faculty?.Name, eventEntity.TargetFaculty))
                    throw new BadRequestException(_localizer["Event_FacultyRestriction"].Value);

                if (!string.IsNullOrWhiteSpace(eventEntity.TargetDepartment) &&
                    !EqualsTurkishIgnoreCase(userWithDept.Department?.Name, eventEntity.TargetDepartment))
                    throw new BadRequestException(_localizer["Event_DepartmentRestriction"].Value);

                if (userWithDept.Role == UserRole.Student && userWithDept.Grade.HasValue)
                {
                    var userGradeInt = (int)userWithDept.Grade.Value;

                    if (eventEntity.MinGrade.HasValue && userGradeInt < eventEntity.MinGrade.Value)
                        throw new BadRequestException(_localizer["Event_GradeTooLow"].Value);

                    if (eventEntity.MaxGrade.HasValue && userGradeInt > eventEntity.MaxGrade.Value)
                        throw new BadRequestException(_localizer["Event_GradeTooHigh"].Value);
                }

                var lastAttendee = await _eventRepository.GetLastAttendeeIncludingDeletedAsync(
                    eventId, userId, trackChanges: true, cancellationToken: ct);

                if (lastAttendee != null)
                {
                    if (!lastAttendee.IsDeleted && lastAttendee.IsActive)
                        throw new ConflictException(_localizer["Event_AlreadyJoined"].Value);

                    if (lastAttendee.IsDeleted && lastAttendee.UpdatedAt.HasValue)
                    {
                        var joinTime = lastAttendee.JoinedAt ?? lastAttendee.CreatedAt;
                        var leftTime = lastAttendee.UpdatedAt.Value;
                        var stayedDuration = leftTime - joinTime;
                        var timeSinceLeft = now - leftTime;

                        if (stayedDuration.TotalMinutes <= 3 && timeSinceLeft.TotalMinutes < 5)
                        {
                            int remainingMinutes = Math.Max(1, (int)Math.Ceiling(5 - timeSinceLeft.TotalMinutes));
                            throw new BadRequestException(
                                _localizer["Event_RejoinCooldown", remainingMinutes]?.Value
                                ?? $"Etkinliğe kısa sürede katılıp ayrıldığınız için {remainingMinutes} dakika boyunca tekrar katılamazsınız.");
                        }
                    }

                    await EnsureEventHasCapacityAsync(eventEntity, eventId, ct);

                    lastAttendee.IsDeleted = false;
                    lastAttendee.IsActive = true;
                    lastAttendee.JoinedAt = now;
                    lastAttendee.UpdatedAt = now;

                    await _unitOfWork.SaveChangesAsync(ct);
                    return;
                }

                await EnsureEventHasCapacityAsync(eventEntity, eventId, ct);

                await _eventRepository.AddAttendeeAsync(new EventAttendee
                {
                    EventId = eventId,
                    UserId = userId,
                    JoinedAt = now
                }, ct);

                await _unitOfWork.SaveChangesAsync(ct);
            }, cancellationToken);

            return _localizer["Res_Event_Joined"].Value;
        }

        private async Task EnsureEventHasCapacityAsync(
            Event eventEntity,
            Guid eventId,
            CancellationToken cancellationToken)
        {
            var activeAttendeeCount = await _eventRepository.GetActiveAttendeeCountAsync(eventId, cancellationToken);
            if (activeAttendeeCount >= eventEntity.Capacity)
            {
                throw new BadRequestException(
                    _localizer["Event_CapacityFull"]?.Value
                    ?? "Bu etkinliğin katılımcı kontenjanı dolmuştur.");
            }
        }

        public async Task<string> CancelEventAsync(
            Guid eventId,
            Guid userId,
            CancelEventRequest request,
            CancellationToken cancellationToken = default)
        {
            await _cancelEventValidator.ValidateAndThrowCustomAsync(request);

            var existingEvent = await _eventRepository.FirstOrDefaultAsync(
                e => e.Id == eventId && !e.IsDeleted,
                trackChanges: true,
                cancellationToken: cancellationToken);

            if (existingEvent == null)
                throw new NotFoundException(_localizer["Event_NotFound"].Value);

            if (existingEvent.UserId != userId)
                throw new ForbiddenException(_localizer["Event_UnauthorizedCancel"].Value);

            if (existingEvent.Status == EventStatus.Cancelled)
                throw new BadRequestException(_localizer["Event_AlreadyCancelled"].Value);

            if (existingEvent.Status != EventStatus.Pending && existingEvent.Status != EventStatus.Approved)
                throw new BadRequestException(
                    _localizer["Event_CannotCancelStatus"]?.Value
                    ?? "Yalnızca beklemede veya onaylanmış etkinlikler iptal edilebilir.");

            var timeDifference = existingEvent.EventDate - DateTime.UtcNow;

            if (timeDifference.TotalHours <= 0)
                throw new BadRequestException(_localizer["Event_CannotCancelPast"].Value);

            if (timeDifference.TotalHours < 4)
                throw new BadRequestException(_localizer["Event_CannotCancelClose"].Value);

            existingEvent.Status = EventStatus.Cancelled;
            existingEvent.IsActive = false;
            existingEvent.CancellationReason = request.Reason;

            await _unitOfWork.SaveChangesAsync(cancellationToken);

            try
            {
                var organizer = await _userRepository.GetUserWithDetailsByIdAsync(userId, cancellationToken);
                if (organizer != null && !string.IsNullOrEmpty(organizer.Email))
                {
                    string organizerSubject = _localizer["EventCancelledOrganizerSubject"].Value;
                    string organizerTemplate = _localizer["EventCancelledOrganizerBody"].Value;
                    string organizerBody = string.Format(organizerTemplate, organizer.FirstName, existingEvent.Title, request.Reason);

                    await _emailService.SendEmailAsync(organizer.Email, organizerSubject, organizerBody, cancellationToken);
                }
            }
            catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
            {
                throw;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Organizatör iptal maili gönderilemedi. EventId: {EventId}", eventId);
            }

            try
            {
                _eventCancellationJob.Enqueue(eventId, request.Reason);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Katılımcı iptal maili işi kuyruğa eklenemedi. EventId: {EventId}", eventId);
            }

            return _localizer["Res_Event_Cancelled"].Value;
        }

        public async Task<List<ParticipantResponse>> GetEventParticipantsAsync(
            Guid eventId,
            Guid currentUserId,
            bool isAdmin = false,
            CancellationToken cancellationToken = default)
        {
            var eventEntity = await _eventRepository.FirstOrDefaultAsync(
                e => e.Id == eventId && !e.IsDeleted,
                cancellationToken: cancellationToken);

            if (eventEntity == null)
                throw new NotFoundException(_localizer["Event_NotFound"].Value);

            var isCreator = eventEntity.UserId == currentUserId;
            var isJoined = await _eventRepository.IsUserJoinedEventAsync(eventId, currentUserId, cancellationToken);

            if (eventEntity.Status != EventStatus.Approved && !isCreator && !isJoined && !isAdmin)
                throw new NotFoundException(_localizer["Event_NotFound"].Value);

            if (!isCreator && !isJoined && !isAdmin)
                throw new ForbiddenException(_localizer["Event_UnauthorizedViewParticipants"]?.Value
                    ?? "Bu etkinliğin katılımcı listesini görüntüleme yetkiniz yok.");

            var participants = await _eventRepository.GetParticipantsByEventIdAsync(eventId, cancellationToken);

            if (participants == null || !participants.Any())
                return new List<ParticipantResponse>();

            return _mapper.Map<List<ParticipantResponse>>(participants);
        }

        public async Task<EventStatisticsResponse> GetEventStatisticsAsync(CancellationToken cancellationToken = default)
        {
            var totalCreatedCount = await _eventRepository.CountAsync(e => !e.IsDeleted, cancellationToken);

            var activeCount = await _eventRepository.CountAsync(e =>
                !e.IsDeleted &&
                e.EventDate > DateTime.UtcNow &&
                e.Status == EventStatus.Approved, cancellationToken);

            var pendingCount = await _eventRepository.CountAsync(e =>
                !e.IsDeleted &&
                e.Status == EventStatus.Pending, cancellationToken);

            return new EventStatisticsResponse
            {
                TotalCreatedEvents = totalCreatedCount,
                ActiveEvents = activeCount,
                PendingEvents = pendingCount
            };
        }

        public async Task<string> LeaveEventAsync(
            Guid eventId,
            Guid userId,
            CancellationToken cancellationToken = default)
        {
            var eventEntity = await _eventRepository.FirstOrDefaultAsync(
                e => e.Id == eventId && !e.IsDeleted,
                cancellationToken: cancellationToken);

            if (eventEntity == null)
                throw new NotFoundException(_localizer["Event_NotFound"].Value);

            var now = DateTime.UtcNow;

            if (eventEntity.EventDate <= now)
                throw new BadRequestException(_localizer["Event_CannotLeavePast"].Value);

            var attendee = await _eventRepository.GetAttendeeAsync(eventId, userId, cancellationToken);
            if (attendee == null)
                throw new NotFoundException(_localizer["Event_NotJoined"].Value);

            _eventRepository.RemoveAttendee(attendee);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return _localizer["Res_Event_LeftSuccessfully"].Value;
        }

        private static bool EqualsTurkishIgnoreCase(string? left, string? right)
        {
            if (string.IsNullOrWhiteSpace(left) || string.IsNullOrWhiteSpace(right))
                return false;

            var trCulture = CultureInfo.GetCultureInfo("tr-TR");
            return string.Compare(left.Trim(), right.Trim(), trCulture, CompareOptions.IgnoreCase) == 0;
        }
    }
}