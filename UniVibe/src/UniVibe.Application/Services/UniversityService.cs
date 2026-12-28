using AutoMapper;
using Microsoft.Extensions.Caching.Memory;
using UniVibe.Application.DTOs.University.Responses;
using UniVibe.Application.Interfaces;
using UniVibe.Application.Interfaces.Repositories;

namespace UniVibe.Application.Services
{
    public sealed class UniversityService : IUniversityService
    {
        private readonly IUniversityRepository _universityRepository;
        private readonly IFacultyRepository _facultyRepository;
        private readonly IDepartmentRepository _departmentRepository;
        private readonly IMemoryCache _memoryCache;
        private readonly IMapper _mapper;

        private static readonly MemoryCacheEntryOptions LookupCacheOptions = new()
        {
            AbsoluteExpirationRelativeToNow = TimeSpan.FromHours(6),
            SlidingExpiration = TimeSpan.FromHours(1),
            Size = 1
        };

        public UniversityService(
            IUniversityRepository universityRepository,
            IFacultyRepository facultyRepository,
            IDepartmentRepository departmentRepository,
            IMemoryCache memoryCache,
            IMapper mapper)
        {
            _universityRepository = universityRepository;
            _facultyRepository = facultyRepository;
            _departmentRepository = departmentRepository;
            _memoryCache = memoryCache;
            _mapper = mapper;
        }

        public async Task<List<UniversityLookupResponse>> GetAllUniversitiesAsync(
            CancellationToken cancellationToken = default)
        {
            const string cacheKey = "all_universities_cache";

            if (_memoryCache.TryGetValue(cacheKey, out List<UniversityLookupResponse>? cached) && cached is not null)
                return cached;

            var universities = await _universityRepository.GetAllAsync(
                u => u.IsActive,
                cancellationToken: cancellationToken);

            var mapped = _mapper.Map<List<UniversityLookupResponse>>(universities.OrderBy(u => u.Name));

            _memoryCache.Set(cacheKey, mapped, LookupCacheOptions);
            return mapped;
        }

        public async Task<List<FacultyLookupResponse>> GetFacultiesByUniversityIdAsync(
            Guid universityId,
            CancellationToken cancellationToken = default)
        {
            if (universityId == Guid.Empty)
                return new List<FacultyLookupResponse>();

            var cacheKey = $"faculties_univ_{universityId}";

            if (_memoryCache.TryGetValue(cacheKey, out List<FacultyLookupResponse>? cached) && cached is not null)
                return cached;

            var universityExists = await _universityRepository.AnyAsync(
                u => u.Id == universityId && u.IsActive,
                cancellationToken: cancellationToken);

            if (!universityExists)
                return new List<FacultyLookupResponse>(); 

            var faculties = await _facultyRepository.GetAllAsync(
                f => f.UniversityId == universityId && f.IsActive,
                cancellationToken: cancellationToken);

            var mapped = _mapper.Map<List<FacultyLookupResponse>>(faculties.OrderBy(f => f.Name));

            _memoryCache.Set(cacheKey, mapped, LookupCacheOptions);
            return mapped;
        }

        public async Task<List<DepartmentLookupResponse>> GetDepartmentsByFacultyIdAsync(
            Guid facultyId,
            CancellationToken cancellationToken = default)
        {
            if (facultyId == Guid.Empty)
                return new List<DepartmentLookupResponse>();

            var cacheKey = $"depts_fac_{facultyId}";

            if (_memoryCache.TryGetValue(cacheKey, out List<DepartmentLookupResponse>? cached) && cached is not null)
                return cached;

            var facultyExists = await _facultyRepository.AnyAsync(
                f => f.Id == facultyId && f.IsActive,
                cancellationToken: cancellationToken);

            if (!facultyExists)
                return new List<DepartmentLookupResponse>();

            var departments = await _departmentRepository.GetAllAsync(
                d => d.FacultyId == facultyId && d.IsActive,
                cancellationToken: cancellationToken);

            var mapped = _mapper.Map<List<DepartmentLookupResponse>>(departments.OrderBy(d => d.Name));

            _memoryCache.Set(cacheKey, mapped, LookupCacheOptions);
            return mapped;
        }
    }
}