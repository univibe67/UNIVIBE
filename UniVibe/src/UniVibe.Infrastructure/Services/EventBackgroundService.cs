using System.Globalization;
using Hangfire;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using UniVibe.Application.Common;
using UniVibe.Application.Interfaces;
using UniVibe.Domain.Enums;
using UniVibe.Infrastructure.Persistence.Context;

namespace UniVibe.Infrastructure.Services
{
    public class EventBackgroundService : IEventBackgroundService
    {
        private const int CompletionDelayHours = 3;
        private const int ReminderLeadHours = 1;

        private readonly UniVibeDbContext _context;
        private readonly IEmailService _emailService;
        private readonly IBackgroundJobClient _backgroundJobClient;
        private readonly IStringLocalizer<SharedResources> _localizer;
        private readonly ILogger<EventBackgroundService> _logger;

        public EventBackgroundService(
            UniVibeDbContext context,
            IEmailService emailService,
            IBackgroundJobClient backgroundJobClient,
            IStringLocalizer<SharedResources> localizer,
            ILogger<EventBackgroundService> logger)
        {
            _context = context;
            _emailService = emailService;
            _backgroundJobClient = backgroundJobClient;
            _localizer = localizer;
            _logger = logger;
        }

        [DisableConcurrentExecution(timeoutInSeconds: 300)]
        public async Task CheckAndUpdateCompletedEventsAsync(CancellationToken cancellationToken = default)
        {
            var culture = new CultureInfo("tr-TR");
            CultureInfo.CurrentCulture = culture;
            CultureInfo.CurrentUICulture = culture;

            var utcNow = DateTime.UtcNow;

            await CompleteExpiredEventsAsync(utcNow, cancellationToken);
            await RejectExpiredPendingEventsAsync(utcNow, cancellationToken);
            await DispatchUpcomingEventRemindersAsync(utcNow, cancellationToken);
        }

        private async Task CompleteExpiredEventsAsync(DateTime utcNow, CancellationToken cancellationToken)
        {
            var threshold = utcNow.AddHours(-CompletionDelayHours);

            var expiredEvents = await _context.Events
                .AsNoTracking()
                .Where(e => e.EventDate < threshold && e.Status == EventStatus.Approved)
                .Select(e => new
                {
                    e.Id,
                    e.Title,
                    OrganizerEmail = e.User != null ? e.User.Email : null,
                    OrganizerFirstName = e.User != null ? e.User.FirstName : null
                })
                .ToListAsync(cancellationToken);

            if (expiredEvents.Count == 0)
                return;

            var ids = expiredEvents.Select(e => e.Id).ToList();

            await _context.Events
                .Where(e => ids.Contains(e.Id) && e.Status == EventStatus.Approved)
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(e => e.Status, EventStatus.Completed)
                    .SetProperty(e => e.IsActive, false)
                    .SetProperty(e => e.UpdatedAt, utcNow),
                    cancellationToken);

            foreach (var ev in expiredEvents)
            {
                if (!string.IsNullOrWhiteSpace(ev.OrganizerEmail))
                {
                    var subject = _localizer["EventCompletedSubject"].Value;
                    var body = string.Format(
                        _localizer["EventCompletedBody"].Value,
                        ev.OrganizerFirstName,
                        ev.Title);

                    EnqueueEmail(ev.OrganizerEmail, subject, body, ev.Id, "Completion");
                }
            }
        }

        private async Task RejectExpiredPendingEventsAsync(DateTime utcNow, CancellationToken cancellationToken)
        {
            await _context.Events
                .Where(e => e.Status == EventStatus.Pending && e.EventDate < utcNow)
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(e => e.Status, EventStatus.Rejected)
                    .SetProperty(e => e.IsActive, false)
                    .SetProperty(e => e.RejectionReason, "Etkinlik tarihi onaylanmadan geçtiği için reddedildi.")
                    .SetProperty(e => e.UpdatedAt, utcNow),
                    cancellationToken);
        }

        private async Task DispatchUpcomingEventRemindersAsync(DateTime utcNow, CancellationToken cancellationToken)
        {
            var reminderWindowEnd = utcNow.AddHours(ReminderLeadHours);

            var upcomingEvents = await _context.Events
                .AsNoTracking()
                .Where(e => e.EventDate <= reminderWindowEnd &&
                            e.EventDate > utcNow &&
                            e.Status == EventStatus.Approved &&
                            !e.IsReminderSent)
                .Select(e => new
                {
                    e.Id,
                    e.Title,
                    e.EventDate,
                    OrganizerEmail = e.User != null ? e.User.Email : null,
                    OrganizerFirstName = e.User != null ? e.User.FirstName : null,
                    Attendees = e.Attendees
                        .Where(a => !a.IsDeleted && a.User != null && a.User.Email != null)
                        .Select(a => new
                        {
                            a.User!.Email,
                            a.User.FirstName
                        })
                        .ToList()
                })
                .ToListAsync(cancellationToken);

            if (upcomingEvents.Count == 0)
                return;

            var ids = upcomingEvents.Select(e => e.Id).ToList();

            await _context.Events
                .Where(e => ids.Contains(e.Id) && !e.IsReminderSent)
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(e => e.IsReminderSent, true)
                    .SetProperty(e => e.UpdatedAt, utcNow),
                    cancellationToken);

            var turkeyTimeZone = GetTurkeyTimeZone();

            foreach (var ev in upcomingEvents)
            {
                var utcDate = DateTime.SpecifyKind(ev.EventDate, DateTimeKind.Utc);
                var localEventTime = TimeZoneInfo.ConvertTimeFromUtc(utcDate, turkeyTimeZone);
                var formattedTime = localEventTime.ToString("HH:mm");
                var remainingMinutes = Math.Max(0, (int)Math.Round((ev.EventDate - utcNow).TotalMinutes));

                if (!string.IsNullOrWhiteSpace(ev.OrganizerEmail))
                {
                    var organizerSubject = string.Format(
                        _localizer["OrganizerReminderSubject"].Value,
                        ev.Title,
                        remainingMinutes);

                    var organizerBody = string.Format(
                        _localizer["OrganizerReminderBody"].Value,
                        ev.OrganizerFirstName,
                        ev.Title,
                        formattedTime,
                        remainingMinutes);

                    EnqueueEmail(ev.OrganizerEmail, organizerSubject, organizerBody, ev.Id, "OrganizerReminder");
                }

                foreach (var attendee in ev.Attendees)
                {
                    if (string.IsNullOrWhiteSpace(attendee.Email))
                        continue;

                    var attendeeSubject = string.Format(
                        _localizer["AttendeeReminderSubject"].Value,
                        remainingMinutes);

                    var attendeeBody = string.Format(
                        _localizer["AttendeeReminderBody"].Value,
                        attendee.FirstName,
                        ev.Title,
                        formattedTime,
                        remainingMinutes);

                    EnqueueEmail(attendee.Email, attendeeSubject, attendeeBody, ev.Id, "AttendeeReminder");
                }
            }
        }

        private void EnqueueEmail(string to, string subject, string body, Guid eventId, string mailType)
        {
            try
            {
                _backgroundJobClient.Enqueue<IEmailService>(
                    service => service.SendEmailAsync(to, subject, body, CancellationToken.None));
            }
            catch (Exception ex)
            {
                _logger.LogError(
                    ex,
                    "{MailType} e-postası kuyruğa eklenemedi. EventId: {EventId}, Recipient: {Recipient}",
                    mailType,
                    eventId,
                    to);
            }
        }

        private static TimeZoneInfo GetTurkeyTimeZone()
        {
            try
            {
                return TimeZoneInfo.FindSystemTimeZoneById("Turkey Standard Time");
            }
            catch (TimeZoneNotFoundException)
            {
                return TimeZoneInfo.FindSystemTimeZoneById("Europe/Istanbul");
            }
        }
    }
}