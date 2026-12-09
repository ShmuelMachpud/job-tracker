using Server.Common;
using Server.Features.Activities.Contracts;
using Server.Features.People.Contracts;
using Server.Features.People.Services;

namespace Server.Features.People.Endpoints;

public static class PersonEndpoints
{
    public static void MapPersonEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/people");

        group.MapGet("/", GetAll);
        group.MapGet("/{id:guid}", GetById);
        group.MapPost("/", Create);
        group.MapPut("/{id:guid}", Update);
        group.MapPatch("/{id:guid}/next-action", SetNextAction);
        group.MapDelete("/{id:guid}", Delete);
    }

    private static async Task<IResult> GetAll(IPersonService service) =>
        Results.Ok(await service.GetAllAsync());

    private static async Task<IResult> GetById(Guid id, IPersonService service)
    {
        var person = await service.GetByIdAsync(id);
        return person is null ? Results.NotFound() : Results.Ok(person);
    }

    private static async Task<IResult> Create(PersonRequest request, IPersonService service)
    {
        var result = await service.CreateAsync(request);
        return result.ToHttpResult(created =>
            Results.Created($"/api/people/{created.Id}", created)
        );
    }

    private static async Task<IResult> Update(
        Guid id,
        PersonRequest request,
        IPersonService service
    )
    {
        var result = await service.UpdateAsync(id, request);
        return result.ToHttpResult(Results.Ok);
    }

    /// <summary>"בוצע" (ריק = לנקות) ו"דחייה" (תאריך חדש) מרשימת "לעשות היום" במסך הראשי.</summary>
    private static async Task<IResult> SetNextAction(
        Guid id,
        NextActionUpdate request,
        IPersonService service
    )
    {
        var result = await service.SetNextActionAsync(id, request);
        return result.ToHttpResult(Results.Ok);
    }

    private static async Task<IResult> Delete(Guid id, IPersonService service)
    {
        var deleted = await service.DeleteAsync(id);
        return deleted ? Results.NoContent() : Results.NotFound();
    }
}
