using Server.Common;
using Server.Features.Goals.Contracts;
using Server.Features.Goals.Data;
using Server.Features.Goals.Entities;

namespace Server.Features.Goals.Services;

public class GoalService : IGoalService
{
    /// <summary>יותר מזה כבר לא נכנס יפה בכרטיס במסך הראשי.</summary>
    private const int MaxGoals = 10;

    private readonly IGoalRepository _repository;
    private readonly TimeProvider _time;

    public GoalService(IGoalRepository repository, TimeProvider time)
    {
        _repository = repository;
        _time = time;
    }

    public Task<IReadOnlyList<Goal>> GetAllAsync() => _repository.GetAllAsync();

    public async Task<Result<IReadOnlyList<Goal>>> ReplaceAllAsync(
        IReadOnlyList<GoalRequest> requests
    )
    {
        var errors = Validate(requests);
        if (errors.Count > 0)
            return Result<IReadOnlyList<Goal>>.Invalid(errors);

        var now = _time.GetUtcNow();
        var goals = requests
            .Select(
                (request, index) =>
                    new Goal
                    {
                        Id = Guid.NewGuid(),
                        ActivityType = request.ActivityType!.Value,
                        Target = request.Target!.Value,
                        Period = request.Period!.Value,
                        Position = index,
                        CreatedAt = now,
                    }
            )
            .ToList();

        await _repository.ReplaceAllAsync(goals);
        return Result<IReadOnlyList<Goal>>.Success(goals);
    }

    /// <summary>
    /// השגיאות נרשמות לפי מיקום היעד ברשימה ("goals[1].target"), כדי שהאתר יסמן את השורה הנכונה.
    /// אותו סוג פעולה ואותה תקופה פעמיים לא מתקבל: שני יעדים כאלה היו סופרים את אותן פעולות.
    /// </summary>
    private static Dictionary<string, string[]> Validate(IReadOnlyList<GoalRequest> requests)
    {
        var errors = new Dictionary<string, string[]>();

        if (requests.Count > MaxGoals)
        {
            errors["goals"] = [$"אפשר עד {MaxGoals} יעדים"];
            return errors;
        }

        for (var i = 0; i < requests.Count; i++)
        {
            var request = requests[i];
            if (request.ActivityType is null)
                errors[$"goals[{i}].activityType"] = ["חובה לבחור סוג פעולה"];
            if (request.Target is not { } target || target < 1 || target > Goal.MaxTarget)
                errors[$"goals[{i}].target"] = [$"מספר בין 1 ל־{Goal.MaxTarget}"];
            if (request.Period is null)
                errors[$"goals[{i}].period"] = ["חובה לבחור יומי או שבועי"];
        }

        var duplicate = requests
            .Where(r => r.ActivityType is not null && r.Period is not null)
            .GroupBy(r => (r.ActivityType, r.Period))
            .Any(group => group.Count() > 1);
        if (duplicate)
            errors.TryAdd("goals", ["אותו סוג פעולה ואותה תקופה מופיעים פעמיים"]);

        return errors;
    }
}
