using System.Linq.Expressions;
using AutoMapper;
using FluentAssertions;
using FluentValidation;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Moq;
using UniVibe.Application.Common;
using UniVibe.Application.DTOs.User.Requests;
using UniVibe.Application.DTOs.User.Responses;
using UniVibe.Application.Exceptions;
using UniVibe.Application.Interfaces;
using UniVibe.Application.Interfaces.Repositories;
using UniVibe.Application.Services;
using UniVibe.Domain.Entities;
using UniVibe.Domain.Enums;

namespace UniVibe.UnitTests.Services
{
    public class UserServiceTests
    {
        private readonly Mock<IUserRepository> _userRepoMock;
        private readonly Mock<IEventRepository> _eventRepoMock;
        private readonly Mock<IEventCancellationJob> _eventCancellationJobMock;
        private readonly Mock<IImageService> _imageServiceMock;
        private readonly Mock<IMapper> _mapperMock;
        private readonly Mock<IUnitOfWork> _unitOfWorkMock;
        private readonly Mock<IStringLocalizer<SharedResources>> _localizerMock;
        private readonly Mock<IValidator<UpdateUserProfileRequest>> _updateProfileValidatorMock;
        private readonly Mock<IValidator<ChangePasswordRequest>> _changePasswordValidatorMock;
        private readonly Mock<IEmailService> _emailServiceMock;
        private readonly Mock<IPasswordHasher> _passwordHasherMock;
        private readonly Mock<ILogger<UserService>> _loggerMock;

        private readonly UserService _userService;

        public UserServiceTests()
        {
            _userRepoMock = new Mock<IUserRepository>();
            _eventRepoMock = new Mock<IEventRepository>();
            _eventCancellationJobMock = new Mock<IEventCancellationJob>();
            _imageServiceMock = new Mock<IImageService>();
            _mapperMock = new Mock<IMapper>();
            _unitOfWorkMock = new Mock<IUnitOfWork>();
            _localizerMock = new Mock<IStringLocalizer<SharedResources>>();
            _updateProfileValidatorMock = new Mock<IValidator<UpdateUserProfileRequest>>();
            _changePasswordValidatorMock = new Mock<IValidator<ChangePasswordRequest>>();
            _emailServiceMock = new Mock<IEmailService>();
            _passwordHasherMock = new Mock<IPasswordHasher>();
            _loggerMock = new Mock<ILogger<UserService>>();

            _userService = new UserService(
                _userRepoMock.Object,
                _imageServiceMock.Object,
                _mapperMock.Object,
                _unitOfWorkMock.Object,
                _localizerMock.Object,
                _updateProfileValidatorMock.Object,
                _emailServiceMock.Object,
                _passwordHasherMock.Object,
                _eventRepoMock.Object,
                _loggerMock.Object,
                _changePasswordValidatorMock.Object,
                _eventCancellationJobMock.Object
            );
        }

        [Fact]
        public async Task GetUserProfileAsync_WhenUserExists_ShouldReturnUserProfileResponse()
        {
            // --- ARRANGE ---
            var userId = Guid.NewGuid();
            var mockUser = new User { Id = userId, FirstName = "Mehmet", Email = "mehmet@test.com" };
            var expectedResponse = new UserProfileResponse { FirstName = "Mehmet" };

            _userRepoMock
                .Setup(r => r.GetUserWithDetailsByIdAsync(userId, It.IsAny<CancellationToken>()))
                .ReturnsAsync(mockUser);

            _mapperMock
                .Setup(m => m.Map<UserProfileResponse>(mockUser))
                .Returns(expectedResponse);

            // --- ACT ---
            var result = await _userService.GetUserProfileAsync(userId);

            // --- ASSERT ---
            result.Should().NotBeNull();
            result.FirstName.Should().Be("Mehmet");
        }

        [Fact]
        public async Task GetUserProfileAsync_WhenUserDoesNotExist_ShouldThrowNotFoundException()
        {
            // --- ARRANGE ---
            var userId = Guid.NewGuid();

            _userRepoMock
                .Setup(r => r.GetUserWithDetailsByIdAsync(userId, It.IsAny<CancellationToken>()))
                .ReturnsAsync((User?)null);

            _localizerMock
                .Setup(l => l["User_NotFound"])
                .Returns(new LocalizedString("User_NotFound", "Kullanıcı bulunamadı."));

            // --- ACT & ASSERT ---
            Func<Task> act = async () => await _userService.GetUserProfileAsync(userId);

            await act.Should().ThrowAsync<NotFoundException>()
                .WithMessage("Kullanıcı bulunamadı.");
        }

        [Fact]
        public async Task DeleteAccountAsync_WhenUserNotFound_ShouldThrowNotFoundException()
        {
            // --- ARRANGE ---
            var userId = Guid.NewGuid();

            _userRepoMock
                .Setup(r => r.FirstOrDefaultAsync(
                    It.IsAny<Expression<Func<User, bool>>>(),
                    true,
                    It.IsAny<CancellationToken>()))
                .ReturnsAsync((User?)null);

            _localizerMock
                .Setup(l => l["User_NotFound"])
                .Returns(new LocalizedString("User_NotFound", "Kullanıcı bulunamadı."));

            // --- ACT & ASSERT ---
            Func<Task> act = async () => await _userService.DeleteAccountAsync(userId);

            await act.Should().ThrowAsync<NotFoundException>()
                .WithMessage("Kullanıcı bulunamadı.");

            _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
            _eventCancellationJobMock.Verify(j => j.Enqueue(It.IsAny<Guid>(), It.IsAny<string>()), Times.Never);
        }

        [Fact]
        public async Task DeleteAccountAsync_ShouldCancelActiveEventsAndEnqueueJob_WithoutEarlyAttendeeDeletion()
        {
            // --- ARRANGE ---
            var userId = Guid.NewGuid();
            var eventId = Guid.NewGuid();

            var user = new User
            {
                Id = userId,
                FirstName = "Mehmet",
                Email = "mehmet@test.com",
                IsActive = true,
                IsDeleted = false
            };

            var activeEvent = new Event
            {
                Id = eventId,
                UserId = userId,
                Status = EventStatus.Approved,
                EventDate = DateTime.UtcNow.AddDays(2),
                IsActive = true,
                IsDeleted = false
            };

            _userRepoMock
                .Setup(r => r.FirstOrDefaultAsync(
                    It.IsAny<Expression<Func<User, bool>>>(),
                    true,
                    It.IsAny<CancellationToken>()))
                .ReturnsAsync(user);

            _eventRepoMock
                .Setup(r => r.GetAllAsync(
                    It.IsAny<Expression<Func<Event, bool>>>(),
                    true,
                    It.IsAny<CancellationToken>()))
                .ReturnsAsync(new List<Event> { activeEvent });

            _localizerMock
                .Setup(l => l[It.IsAny<string>()])
                .Returns((string key) => key == "Auth_AccountDeleteEmailBody"
                    ? new LocalizedString(key, "Merhaba {0}")
                    : new LocalizedString(key, key));

            var sequence = new MockSequence();

            _eventRepoMock
                .InSequence(sequence)
                .Setup(r => r.RemoveAttendeesByUserIdAsync(userId, It.IsAny<CancellationToken>()))
                .Returns(Task.CompletedTask);

            _unitOfWorkMock
                .InSequence(sequence)
                .Setup(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()))
                .ReturnsAsync(1);

            _eventCancellationJobMock
                .InSequence(sequence)
                .Setup(j => j.Enqueue(eventId, "Event_OrganizerDeletedReason"));

            // --- ACT ---
            var result = await _userService.DeleteAccountAsync(userId);

            // --- ASSERT ---
            result.Should().Be("Res_User_AccountFrozen");

            user.IsActive.Should().BeFalse();
            user.IsDeleted.Should().BeTrue();
            user.DeletedAt.Should().NotBeNull();
            user.RefreshToken.Should().BeNull();

            activeEvent.Status.Should().Be(EventStatus.Cancelled);
            activeEvent.IsActive.Should().BeFalse();
            activeEvent.CancellationReason.Should().Be("Event_OrganizerDeletedReason");

            // Erken katılımcı soft-delete / N+1 sorgusu yapılmamalı (processor mail sonrası temizler)
            _eventRepoMock.Verify(
                r => r.GetEventWithDetailsByIdAsync(It.IsAny<Guid>(), It.IsAny<bool>(), It.IsAny<CancellationToken>()),
                Times.Never);

            _eventRepoMock.Verify(
                r => r.RemoveAttendeesByUserIdAsync(userId, It.IsAny<CancellationToken>()),
                Times.Once);

            _unitOfWorkMock.Verify(
                u => u.SaveChangesAsync(It.IsAny<CancellationToken>()),
                Times.Once);

            _eventCancellationJobMock.Verify(
                j => j.Enqueue(eventId, "Event_OrganizerDeletedReason"),
                Times.Once);

            _emailServiceMock.Verify(
                e => e.SendEmailAsync("mehmet@test.com", "Auth_AccountDeleteEmailSubject", "Merhaba Mehmet", It.IsAny<CancellationToken>()),
                Times.Once);
        }

        [Fact]
        public async Task DeleteAccountAsync_WhenEmailThrowsNonCancellationException_ShouldStillReturnResult()
        {
            // --- ARRANGE ---
            var userId = Guid.NewGuid();
            var user = new User
            {
                Id = userId,
                FirstName = "Mehmet",
                Email = "mehmet@test.com",
                IsActive = true
            };

            _userRepoMock
                .Setup(r => r.FirstOrDefaultAsync(
                    It.IsAny<Expression<Func<User, bool>>>(),
                    true,
                    It.IsAny<CancellationToken>()))
                .ReturnsAsync(user);

            _eventRepoMock
                .Setup(r => r.GetAllAsync(
                    It.IsAny<Expression<Func<Event, bool>>>(),
                    true,
                    It.IsAny<CancellationToken>()))
                .ReturnsAsync(new List<Event>());

            _localizerMock
                .Setup(l => l[It.IsAny<string>()])
                .Returns((string key) => key == "Auth_AccountDeleteEmailBody"
                    ? new LocalizedString(key, "Merhaba {0}")
                    : new LocalizedString(key, key));

            _emailServiceMock
                .Setup(e => e.SendEmailAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
                .ThrowsAsync(new InvalidOperationException("SMTP hatası"));

            // --- ACT ---
            var result = await _userService.DeleteAccountAsync(userId);

            // --- ASSERT ---
            result.Should().Be("Res_User_AccountFrozen");
            _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
        }
    }
}