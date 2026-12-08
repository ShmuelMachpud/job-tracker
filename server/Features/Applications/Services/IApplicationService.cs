using Server.Common;
using Server.Features.Applications.Contracts;
using Server.Features.Applications.Entities;

namespace Server.Features.Applications.Services;

public interface IApplicationService
{
    Task<IReadOnlyList<JobApplication>> GetAllAsync();
    Task<JobApplication?> GetByIdAsync(Guid id);
    Task<Result<JobApplication>> CreateAsync(CreateApplicationRequest request);
    Task<Result<JobApplication>> UpdateAsync(Guid id, ApplicationDetailsRequest request);
    Task<Result<JobApplication>> ChangeStatusAsync(Guid id, ChangeStatusRequest request);
    Task<bool> DeleteAsync(Guid id);
}
