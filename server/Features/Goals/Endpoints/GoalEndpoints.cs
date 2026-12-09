using Server.Common;
using Server.Features.Goals.Contracts;
using Server.Features.Goals.Services;

namespace Server.Features.Goals.Endpoints;

public static class GoalEndpoints
{
    public static void MapGoalEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/goals");

        group.MapGet("/", GetAll);
        group.MapPut("/", ReplaceAll);
    }

    private static async Task<IResult> GetAll(IGoalService service) =>
        Results.Ok(await service.GetAllAsync());

    /// <summary>כרטיס היעדים נשמר כולו בבת אחת: הרשימה שנשלחת מחליפה את כל היעדים.</summary>
    private static async Task<IResult> ReplaceAll(
        IReadOnlyList<GoalRequest> requests,
        IGoalService service
    )
    {
        var result = await service.ReplaceAllAsync(requests);
        return result.ToHttpResult(Results.Ok);
    }
}
