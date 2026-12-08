using Server.Features.Applications.Entities;

namespace Server.Features.Applications.Data;

public interface IApplicationRepository
{
    Task<IReadOnlyList<JobApplication>> GetAllAsync();
    Task<JobApplication?> GetByIdAsync(Guid id);
    Task<bool> ExistsAsync(Guid id);
    Task AddAsync(JobApplication application);
    Task<bool> UpdateAsync(JobApplication application);
    Task<bool> DeleteAsync(Guid id);
}