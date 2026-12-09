using Server.Common;
using Server.Features.Goals.Contracts;
using Server.Features.Goals.Entities;

namespace Server.Features.Goals.Services;

public interface IGoalService
{
    Task<IReadOnlyList<Goal>> GetAllAsync();

    /// <summary>שומר את כל היעדים מחדש, לפי הסדר שנשלח. רשימה ריקה = אין יעדים.</summary>
    Task<Result<IReadOnlyList<Goal>>> ReplaceAllAsync(IReadOnlyList<GoalRequest> requests);
}
