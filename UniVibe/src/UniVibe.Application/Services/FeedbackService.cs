using AutoMapper;
using FluentValidation;
using Microsoft.Extensions.Localization;
using UniVibe.Application.Common;
using UniVibe.Application.DTOs.Feedback.Request;
using UniVibe.Application.DTOs.Feedback.Response;
using UniVibe.Application.Exceptions;
using UniVibe.Application.Interfaces;
using UniVibe.Application.Interfaces.Repositories;
using UniVibe.Domain.Entities;

namespace UniVibe.Application.Services
{
    public sealed class FeedbackService : IFeedbackService
    {
        private readonly IFeedbackRepository _feedbackRepository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;
        private readonly IStringLocalizer<SharedResources> _localizer;
        private readonly IValidator<CreateFeedbackRequest> _createFeedbackValidator;

        public FeedbackService(
            IFeedbackRepository feedbackRepository,
            IUnitOfWork unitOfWork,
            IMapper mapper,
            IStringLocalizer<SharedResources> localizer,
            IValidator<CreateFeedbackRequest> createFeedbackValidator)
        {
            _feedbackRepository = feedbackRepository;
            _unitOfWork = unitOfWork;
            _mapper = mapper;
            _localizer = localizer;
            _createFeedbackValidator = createFeedbackValidator;
        }

        public async Task<List<FeedbackResponse>> GetAllFeedbacksAsync(
            CancellationToken cancellationToken = default)
        {
            var feedbacks = await _feedbackRepository.GetAllFeedbacksWithUserAsync(cancellationToken);
            return _mapper.Map<List<FeedbackResponse>>(feedbacks);
        }

        public async Task<string> CreateFeedbackAsync(
            Guid userId,
            CreateFeedbackRequest dto,
            CancellationToken cancellationToken = default)
        {
            await _createFeedbackValidator.ValidateAndThrowCustomAsync(dto);

            var todayCount = await _feedbackRepository.GetTodayFeedbackCountByUserIdAsync(
                userId,
                cancellationToken);

            if (todayCount >= 2)
                throw new BadRequestException(_localizer["Res_Feedback_DailyLimitExceeded"].Value);

            var feedback = new Feedback
            {
                UserId = userId,
                Subject = dto.Subject,
                Message = dto.Message,
                IsResolved = false
            };

            await _feedbackRepository.AddAsync(feedback, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return _localizer["Res_Feedback_Created"].Value;
        }

        public async Task<string> ResolveFeedbackAsync(
            Guid feedbackId,
            CancellationToken cancellationToken = default)
        {
            var feedback = await _feedbackRepository.GetFeedbackWithUserByIdAsync(
                feedbackId,
                trackChanges: true,
                cancellationToken: cancellationToken);

            if (feedback == null)
                throw new NotFoundException(_localizer["Res_Feedback_NotFound"].Value);

            feedback.IsResolved = true;

            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return _localizer["Res_Feedback_Resolved"].Value;
        }
    }
}