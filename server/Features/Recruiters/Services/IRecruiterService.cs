using Server.Common;
using Server.Features.Recruiters.Contracts;
using Server.Features.Recruiters.Entities;

namespace Server.Features.Recruiters.Services;

public interface IRecruiterService
{
    Task<IReadOnlyList<Recruiter>> GetAllAsync();
    Task<Recruiter?> GetByIdAsync(Guid id);
    Task<Result<Recruiter>> CreateAsync(RecruiterRequest request);
    Task<Result<Recruiter>> UpdateAsync(Guid id, RecruiterRequest request);
    Task<bool> DeleteAsync(Guid id);
}
