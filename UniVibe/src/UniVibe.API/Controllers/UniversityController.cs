using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UniVibe.Application.Common;
using UniVibe.Application.DTOs.University.Responses;
using UniVibe.Application.Interfaces;

namespace UniVibe.API.Controllers
{
    [Route("api/universities")]
    [ApiController]
    [AllowAnonymous]
    public sealed class UniversityController : ControllerBase
    {
        private readonly IUniversityService _universityService;

        public UniversityController(IUniversityService universityService)
        {
            _universityService = universityService;
        }

        [HttpGet]
        public async Task<IActionResult> GetAllUniversities(CancellationToken cancellationToken = default)
        {
            var result = await _universityService.GetAllUniversitiesAsync(cancellationToken);
            return Ok(ApiResponse<List<UniversityLookupResponse>>.Success(result));
        }

        [HttpGet("{universityId:guid}/faculties")]
        public async Task<IActionResult> GetFacultiesByUniversityId(
            Guid universityId,
            CancellationToken cancellationToken = default)
        {
            var result = await _universityService.GetFacultiesByUniversityIdAsync(universityId, cancellationToken);
            return Ok(ApiResponse<List<FacultyLookupResponse>>.Success(result));
        }

        [HttpGet("faculties/{facultyId:guid}/departments")]
        public async Task<IActionResult> GetDepartments(
            Guid facultyId,
            CancellationToken cancellationToken = default)
        {
            var result = await _universityService.GetDepartmentsByFacultyIdAsync(facultyId, cancellationToken);
            return Ok(ApiResponse<List<DepartmentLookupResponse>>.Success(result));
        }
    }
}