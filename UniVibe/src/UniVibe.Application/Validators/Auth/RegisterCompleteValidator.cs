using FluentValidation;
using Microsoft.Extensions.Localization;
using UniVibe.Application.Common;
using UniVibe.Application.DTOs.Auth.Requests;

namespace UniVibe.Application.Validators.Auth
{
    public class RegisterCompleteValidator : AbstractValidator<RegisterCompleteRequest>
    {
        public RegisterCompleteValidator(IStringLocalizer<SharedResources> localizer)
        {
            RuleFor(x => x.Token)
                .NotEmpty().WithMessage(x => localizer["Val_MissingToken"].Value);

            RuleFor(x => x.Password)
                .NotEmpty().WithMessage(x => localizer["Val_Required"].Value)
                .MinimumLength(8).WithMessage(x => localizer["Val_PassMinLength"].Value)
                .Matches(@"[A-Z]").WithMessage(x => localizer["Val_PassUppercase"].Value)
                .Matches(@"[a-z]").WithMessage(x => localizer["Val_PassLowercaseRequired"]?.Value ?? localizer["Val_PassLowercase"]?.Value ?? "Şifre en az bir küçük harf içermelidir.")
                .Matches(@"[0-9]").WithMessage(x => localizer["Val_PassDigit"].Value);

            RuleFor(x => x.FirstName)
                .NotEmpty().WithMessage(x => localizer["Val_Required"].Value)
                .MaximumLength(50).WithMessage(x => localizer["Val_MaxLength"].Value);

            RuleFor(x => x.LastName)
                .NotEmpty().WithMessage(x => localizer["Val_Required"].Value)
                .MaximumLength(50).WithMessage(x => localizer["Val_MaxLength"].Value);

            RuleFor(x => x.DepartmentId)
                .NotEmpty().WithMessage(x => localizer["Val_SelectDepartment"].Value);

            RuleFor(x => x.Grade)
                .IsInEnum()
                .When(x => x.Grade.HasValue)
                .WithMessage(x => localizer["Val_InvalidGrade"].Value);

            RuleFor(x => x.PhoneNumber)
                .MaximumLength(20).WithMessage(x => localizer["Val_MaxLength"].Value)
                .Matches(@"^\+?[0-9\s\-()]{7,20}$")
                .When(x => !string.IsNullOrWhiteSpace(x.PhoneNumber))
                .WithMessage(x => localizer["Val_InvalidPhone"]?.Value ?? "Geçersiz telefon numarası.");

            RuleFor(x => x.Title)
                .MaximumLength(100)
                    .When(x => !string.IsNullOrWhiteSpace(x.Title))
                    .WithMessage(x => localizer["Val_MaxLength"].Value);

            RuleFor(x => x.Username)
                .NotEmpty().WithMessage(x => localizer["Val_Required"].Value)
                .MinimumLength(3).WithMessage(x => localizer["Val_MinLength"].Value)
                .MaximumLength(20).WithMessage(x => localizer["Val_MaxLength"].Value)
                .Matches("^[a-zA-Z0-9_]*$").WithMessage(x => localizer["Val_InvalidUsername"].Value);
        }
    }
}