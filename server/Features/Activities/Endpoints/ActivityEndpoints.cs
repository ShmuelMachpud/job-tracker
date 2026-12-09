using Server.Common;
using Server.Features.Activities.Contracts;
using Server.Features.Activities.Services;

namespace Server.Features.Activities.Endpoints;

public static class ActivityEndpoints
{
    public static void MapActivityEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/activities");

        group.MapGet("/", GetAll);
        group.MapPost("/", Create);
        group.MapPut("/{id:guid}", Update);
        group.MapDelete("/{id:guid}", Delete);
    }

    private static async Task<IResult> GetAll(IActivityService service) =>
        Results.Ok(await service.GetAllAsync());

    private static async Task<IResult> Create(ActivityRequest request, IActivityService service)
    {
        var result = await service.CreateAsync(request);
        return result.ToHttpResult(created =>
            Results.Created($"/api/activities/{created.Activity.Id}", created)
        );
    }

    private static async Task<IResult> Update(
        Guid id,
        ActivityRequest request,
        IActivityService service
    )
    {
        var result = await service.UpdateAsync(id, request);
        return result.ToHttpResult(Results.Ok);
    }

    /// <summary>מחזיר את מה שהשתנה בגלל המחיקה: "קשר אחרון" של האדם חושב מחדש.</summary>
    private static async Task<IResult> Delete(Guid id, IActivityService service)
    {
        var result = await service.DeleteAsync(id);
        return result.ToHttpResult(Results.Ok);
    }
}
