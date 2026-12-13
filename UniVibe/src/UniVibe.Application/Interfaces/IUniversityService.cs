using UniVibe.Application.DTOs.University.Responses;

namespace UniVibe.Application.Interfaces
{
    public interface IUniversityService
    {
        Task<List<UniversityLookupResponse>> GetAllUniversitiesAsync(
            CancellationToken cancellationToken = default);

        Task<List<FacultyLookupResponse>> GetFacultiesByUniversityIdAsync(
            Guid universityId,
            CancellationToken cancellationToken = default);

        Task<List<DepartmentLookupResponse>> GetDepartmentsByFacultyIdAsync(
            Guid facultyId,
            CancellationToken cancellationToken = default);
    }
}