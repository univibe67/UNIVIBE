using FluentValidation;
using Microsoft.Extensions.Localization;
using UniVibe.Application.Common;
using UniVibe.Application.DTOs.Event.Requests;

namespace UniVibe.Application.Validators.Event
{
    public sealed class RejectEventRequestValidator : AbstractValidator<RejectEventRequest>
    {
        public RejectEventRequestValidator(IStringLocalizer<SharedResources> localizer)
        {
            RuleFor(x => x.Reason)
                .NotEmpty().WithMessage(x => localizer["Val_Required"].Value)
                .MaximumLength(500).WithMessage(x => localizer["Val_MaxLength"].Value);
        }
    }
}