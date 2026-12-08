namespace UniVibe.Application.Interfaces
{
    public interface IEventBackgroundService
    {
        Task CheckAndUpdateCompletedEventsAsync(CancellationToken cancellationToken = default);
    }
}