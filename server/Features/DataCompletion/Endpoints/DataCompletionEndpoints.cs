using Server.Common;
using Server.Features.DataCompletion.Contracts;
using Server.Features.DataCompletion.Services;

namespace Server.Features.DataCompletion.Endpoints;

/// <summary>
/// מסך השלמת הנתונים: תיקונים מהירים ומיזוג כפילויות.
/// הרשימות (מה חסר, מה כפול) מחושבות באתר מהנתונים שכבר נטענו, ולכן אין כאן נתיב GET.
/// </summary>
public static class DataCompletionEndpoints
{
    public static void MapDataCompletionEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/data-completion");

        group.MapPatch("/jobs/{id:guid}", FixJob);
        group.MapPatch("/people/{id:guid}", FixPerson);
        group.MapPost("/people/merge", MergePeople);
        group.MapPost("/organizations/merge", MergeOrganizations);
    }

    private static async Task<IResult> FixJob(
        Guid id,
        JobFixRequest request,
        IDataCompletionService service
    ) => (await service.FixJobAsync(id, request)).ToHttpResult(Results.Ok);

    private static async Task<IResult> FixPerson(
        Guid id,
        PersonFixRequest request,
        IDataCompletionService service
    ) => (await service.FixPersonAsync(id, request)).ToHttpResult(Results.Ok);

    /// <summary>מחזיר את האדם שנשאר, אחרי המיזוג.</summary>
    private static async Task<IResult> MergePeople(MergeRequest request, IMergeService service) =>
        (await service.MergePeopleAsync(request)).ToHttpResult(Results.Ok);

    /// <summary>מחזיר את הארגון שנשאר, אחרי המיזוג.</summary>
    private static async Task<IResult> MergeOrganizations(
        MergeRequest request,
        IMergeService service
    ) => (await service.MergeOrganizationsAsync(request)).ToHttpResult(Results.Ok);
}
