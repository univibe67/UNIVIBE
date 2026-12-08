using UniVibe.Domain.Entities;

namespace UniVibe.Application.Interfaces.Repositories
{
    public interface IEventMessageRepository : IRepository<EventMessage>
    {
        Task<List<EventMessage>> GetMessagesByEventIdAsync(Guid eventId, int pageNumber, int pageSize, CancellationToken cancellationToken = default);
        Task<EventMessage?> GetByIdWithUserAsync(Guid id, CancellationToken cancellationToken = default);
        Task<EventMessage?> GetLastMessageByEventIdAsync(Guid eventId, Guid userId, CancellationToken cancellationToken = default);
    }
}