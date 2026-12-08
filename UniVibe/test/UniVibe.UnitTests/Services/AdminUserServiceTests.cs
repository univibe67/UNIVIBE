using AutoMapper;
using FluentAssertions;
using FluentValidation;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Moq;
using UniVibe.Application.Common;
using UniVibe.Application.DTOs.User.Responses;
using UniVibe.Application.Exceptions;
using UniVibe.Application.Interfaces;
using UniVibe.Application.Interfaces.Repositories;
using UniVibe.Application.Services;
using UniVibe.Domain.Entities;
using UniVibe.Domain.Enums;

namespace UniVibe.UnitTests.Services
{
    public class AdminUserServiceTests
    {
        private readonly Mock<IUserRepository> _userRepoMock;
        private readonly Mock<IEventRepository> _eventRepoMock;
        private readonly Mock<IEventCancellationJob> _eventCancellationJobMock;
        private readonly Mock<IUnitOfWork> _unitOfWorkMock;
        private readonly Mock<IMapper> _mapperMock;
        private readonly Mock<ILogger<AdminUserService>> _loggerMock;
        private readonly Mock<IStringLocalizer<SharedResources>> _localizerMock;

        private readonly AdminUserService _adminUserService;

        public AdminUserServiceTests()
        {
            _userRepoMock = new Mock<IUserRepository>();
            _eventRepoMock = new Mock<IEventRepository>();
            _eventCancellationJobMock = new Mock<IEventCancellationJob>();
            _unitOfWorkMock = new Mock<IUnitOfWork>();
            _mapperMock = new Mock<IMapper>();
            _localizerMock = new Mock<IStringLocalizer<SharedResources>>();
            _loggerMock = new Mock<ILogger<AdminUserService>>();

            _adminUserService = new AdminUserService(
                _userRepoMock.Object,
                _unitOfWorkMock.Object,
                _mapperMock.Object,
                _localizerMock.Object,
                _eventRepoMock.Object,
                _eventCancellationJobMock.Object,
                _loggerMock.Object
            );
        }

        // ==========================================
        // 1. TESTS FOR GetAllUsersAsync
        // ==========================================
        [Fact]
        public async Task GetAllUsersAsync_ShouldReturnPaginatedUsers_WhenUsersExist()
        {
            // Arrange
            var users = new List<User>
                {
                 new User { Id = Guid.NewGuid(), FirstName = "Mertcan", Email = "mertcan@test.com" }
                };
            var expectedResponse = new List<UserListResponse>
                {
               new UserListResponse { FirstName = "Mertcan", Email = "mertcan@test.com" }
                };

            _userRepoMock.Setup(r => r.GetPagedUsersIncludingDeletedAsync(1, 10, It.IsAny<CancellationToken>()))
                .ReturnsAsync((users, users.Count));

            _mapperMock.Setup(m => m.Map<List<UserListResponse>>(users))
                .Returns(expectedResponse);

            var result = await _adminUserService.GetAllUsersAsync(1, 10);

            result.Should().NotBeNull();
            result.Items.Should().HaveCount(1);
            result.Items[0].FirstName.Should().Be("Mertcan");
            result.TotalCount.Should().Be(1);
            result.PageNumber.Should().Be(1);
            result.PageSize.Should().Be(10);
        }

        // ==========================================
        // 2. TESTS FOR ChangeUserRoleAsync
        // ==========================================
        [Fact]
        public async Task ChangeUserRoleAsync_WhenAdminTriesToChangeOwnRole_ShouldThrowBadRequestException()
        {
            var adminId = Guid.NewGuid();
            var newRole = UserRole.Admin;

            _localizerMock.Setup(l => l["Admin_CannotChangeOwnRole"])
                .Returns(new LocalizedString("Admin_CannotChangeOwnRole", "Kendi rolünüzü değiştiremezsiniz."));

            Func<Task> act = async () => await _adminUserService.ChangeUserRoleAsync(adminId, newRole, adminId);

            await act.Should().ThrowAsync<BadRequestException>()
                .WithMessage("Kendi rolünüzü değiştiremezsiniz.");
        }

        [Fact]
        public async Task ChangeUserRoleAsync_WhenUserNotFound_ShouldThrowNotFoundException()
        {
            // Arrange
            var adminId = Guid.NewGuid();
            var targetUserId = Guid.NewGuid();
            var newRole = UserRole.Teacher;

            _userRepoMock.Setup(r => r.GetByIdIncludingDeletedAsync(targetUserId, It.IsAny<bool>(), It.IsAny<CancellationToken>()))
                .ReturnsAsync((User?)null);

            _localizerMock.Setup(l => l["Res_User_NotFound"])
                .Returns(new LocalizedString("Res_User_NotFound", "Kullanıcı bulunamadı."));

            // Act & Assert
            Func<Task> act = async () => await _adminUserService.ChangeUserRoleAsync(targetUserId, newRole, adminId);

            await act.Should().ThrowAsync<NotFoundException>()
                .WithMessage("Kullanıcı bulunamadı.");
        }

        [Fact]
        public async Task ChangeUserRoleAsync_WhenValid_ShouldChangeRoleSuccessfully()
        {
            // Arrange
            var adminId = Guid.NewGuid();
            var targetUserId = Guid.NewGuid();
            var user = new User { Id = targetUserId, Role = UserRole.Student };

            _userRepoMock.Setup(r => r.GetByIdIncludingDeletedAsync(targetUserId, It.IsAny<bool>(), It.IsAny<CancellationToken>()))
                .ReturnsAsync(user);

            _localizerMock.Setup(l => l["Res_User_RoleChanged"])
                .Returns(new LocalizedString("Res_User_RoleChanged", "Kullanıcı rolü başarıyla değiştirildi."));

            // Act
            var result = await _adminUserService.ChangeUserRoleAsync(targetUserId, UserRole.Teacher, adminId);

            // Assert
            result.Should().Be("Kullanıcı rolü başarıyla değiştirildi.");
            user.Role.Should().Be(UserRole.Teacher);
            _unitOfWorkMock.Verify(u => u.SaveChangesAsync(default), Times.Once);
        }

        // ==========================================
        // 3. TESTS FOR SuspendUserAsync
        // ==========================================
        [Fact]
        public async Task SuspendUserAsync_WhenAdminTriesToSuspendSelf_ShouldThrowBadRequestException()
        {
            var adminId = Guid.NewGuid();

            _localizerMock.Setup(l => l["Admin_CannotSuspendOwnAccount"])
                .Returns(new LocalizedString("Admin_CannotSuspendOwnAccount", "Kendi hesabınızı askıya alamazsınız."));


            Func<Task> act = async () => await _adminUserService.SuspendUserAsync(adminId, adminId);

            await act.Should().ThrowAsync<BadRequestException>()
                .WithMessage("Kendi hesabınızı askıya alamazsınız.");
        }

        [Fact]
        public async Task SuspendUserAsync_WhenUserValid_ShouldSuspendSuccessfully()
        {
            // Arrange
            var adminId = Guid.NewGuid();
            var targetUserId = Guid.NewGuid();
            var user = new User { Id = targetUserId, IsActive = true, IsDeleted = false };

            _userRepoMock.Setup(r => r.GetByIdIncludingDeletedAsync(targetUserId, It.IsAny<bool>(), It.IsAny<CancellationToken>()))
                .ReturnsAsync(user);

            _localizerMock.Setup(l => l["Res_User_Suspended"])
                .Returns(new LocalizedString("Res_User_Suspended", "Kullanıcı hesabı askıya alındı."));

            // Act
            var result = await _adminUserService.SuspendUserAsync(targetUserId, adminId);

            // Assert
            result.Should().Be("Kullanıcı hesabı askıya alındı.");
            user.IsActive.Should().BeFalse();
            user.RefreshToken.Should().BeNull();
            _unitOfWorkMock.Verify(u => u.SaveChangesAsync(default), Times.Once);
        }

        // ==========================================
        // 4. TESTS FOR ActivateUserAsync
        // ==========================================
        [Fact]
        public async Task ActivateUserAsync_WhenUserExists_ShouldActivateSuccessfully()
        {
            // Arrange
            var targetUserId = Guid.NewGuid();
            var user = new User { Id = targetUserId, IsActive = false, IsDeleted = true, DeletedAt = DateTime.UtcNow };

            _userRepoMock.Setup(r => r.GetByIdIncludingDeletedAsync(targetUserId, It.IsAny<bool>(), It.IsAny<CancellationToken>()))
                .ReturnsAsync(user);

            _localizerMock.Setup(l => l["Res_User_Activated"])
                .Returns(new LocalizedString("Res_User_Activated", "Kullanıcı hesabı aktifleştirildi."));

            // Act
            var result = await _adminUserService.ActivateUserAsync(targetUserId);

            // Assert
            result.Should().Be("Kullanıcı hesabı aktifleştirildi.");
            user.IsActive.Should().BeTrue();
            user.IsDeleted.Should().BeFalse();
            user.DeletedAt.Should().BeNull();
            _unitOfWorkMock.Verify(u => u.SaveChangesAsync(default), Times.Once);
        }

        // ==========================================
        // 5. TESTS FOR DeleteUserAsync
        // ==========================================
        [Fact]
        public async Task DeleteUserAsync_WhenAdminTriesToDeleteSelf_ShouldThrowBadRequestException()
        {
            var adminId = Guid.NewGuid();

            _localizerMock.Setup(l => l["Admin_CannotDeleteOwnAccount"])
                .Returns(new LocalizedString("Admin_CannotDeleteOwnAccount", "Kendi hesabınızı silemezsiniz."));

            Func<Task> act = async () => await _adminUserService.DeleteUserAsync(adminId, adminId);

            await act.Should().ThrowAsync<BadRequestException>()
                .WithMessage("Kendi hesabınızı silemezsiniz.");
        }

        [Fact]
        public async Task DeleteUserAsync_WhenUserExists_ShouldMarkAsDeletedAndCancelEvents()
        {
            var adminId = Guid.NewGuid();
            var targetUserId = Guid.NewGuid();
            var user = new User { Id = targetUserId, IsActive = true, IsDeleted = false };

            var activeEvents = new List<Event>
                {
                    new Event { Id = Guid.NewGuid(), UserId = targetUserId, Status = EventStatus.Approved, EventDate = DateTime.UtcNow.AddDays(1) }
                };

            _userRepoMock.Setup(r => r.GetByIdIncludingDeletedAsync(targetUserId, It.IsAny<bool>(), It.IsAny<CancellationToken>()))
                .ReturnsAsync(user);

            _eventRepoMock.Setup(r => r.GetAllAsync(It.IsAny<System.Linq.Expressions.Expression<Func<Event, bool>>>(), It.IsAny<bool>(), It.IsAny<CancellationToken>()))
                .ReturnsAsync(activeEvents);

            _localizerMock.Setup(l => l["Res_User_Deleted"])
                .Returns(new LocalizedString("Res_User_Deleted", "Kullanıcı silindi."));

            _localizerMock.Setup(l => l["Event_OrganizerAdminDeletedReason"])
                .Returns(new LocalizedString("Event_OrganizerAdminDeletedReason", "Organizatör hesabı yönetici tarafından silindiği için etkinlik iptal edildi."));

            var result = await _adminUserService.DeleteUserAsync(targetUserId, adminId);

            result.Should().Be("Kullanıcı silindi.");
            user.IsDeleted.Should().BeTrue();
            user.IsActive.Should().BeFalse();
            activeEvents[0].Status.Should().Be(EventStatus.Cancelled);
            _unitOfWorkMock.Verify(u => u.SaveChangesAsync(default), Times.Once);
        }
    }
}