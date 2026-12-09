using Server.Common;
using Server.Features.Activities.Contracts;
using Server.Features.Activities.Entities;

namespace Server.Features.Activities.Services;

public interface IActivityService
{
    Task<IReadOnlyList<Activity>> GetAllAsync();
    Task<Result<ActivityResponse>> CreateAsync(ActivityRequest request);
    Task<Result<ActivityResponse>> UpdateAsync(Guid id, ActivityRequest request);
    Task<Result<ActivityChanges>> DeleteAsync(Guid id);
}
