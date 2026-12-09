using Server.Common;
using Server.Features.Catalogs.Data;
using Server.Features.DataCompletion.Contracts;
using Server.Features.DataCompletion.Data;
using Server.Features.Organizations.Entities;
using Server.Features.People.Data;
using Server.Features.People.Entities;

namespace Server.Features.DataCompletion.Services;

/// <summary>
/// מה שנשאר קובע: השם, הסוג והפרטים שלו לא משתנים. פרט שחסר בו מושלם מזה שנמחק,
/// וההערות של שניהם מחוברות. כל המשרות, הפעולות (ובארגון גם האנשים) עוברים אליו.
/// </summary>
public class MergeService : IMergeService
{
    private readonly IMergeRepository _repository;
    private readonly IPersonRepository _people;
    private readonly ICatalogRepository<Organization> _organizations;
    private readonly TimeProvider _time;

    public MergeService(
        IMergeRepository repository,
        IPersonRepository people,
        ICatalogRepository<Organization> organizations,
        TimeProvider time
    )
    {
        _repository = repository;
        _people = people;
        _organizations = organizations;
        _time = time;
    }

    public async Task<Result<Person>> MergePeopleAsync(MergeRequest request)
    {
        if (Validate(request) is { } errors)
            return Result<Person>.Invalid(errors);

        var kept = await _people.GetByIdAsync(request.KeepId!.Value);
        var removed = await _people.GetByIdAsync(request.RemoveId!.Value);
        if (kept is null || removed is null)
            return Result<Person>.NotFound();

        var merged = Combine(kept, removed, _time.GetUtcNow());
        return await _repository.MergePeopleAsync(merged, removed.Id)
            ? Result<Person>.Success(merged)
            : Result<Person>.NotFound();
    }

    public async Task<Result<Organization>> MergeOrganizationsAsync(MergeRequest request)
    {
        if (Validate(request) is { } errors)
            return Result<Organization>.Invalid(errors);

        var kept = await _organizations.GetByIdAsync(request.KeepId!.Value);
        var removed = await _organizations.GetByIdAsync(request.RemoveId!.Value);
        if (kept is null || removed is null)
            return Result<Organization>.NotFound();

        var merged = Combine(kept, removed, _time.GetUtcNow());
        return await _repository.MergeOrganizationsAsync(merged, removed.Id)
            ? Result<Organization>.Success(merged)
            : Result<Organization>.NotFound();
    }

    /// <summary>
    /// השיוך עובר מהאדם שנמחק רק כשאצל מי שנשאר הוא לא ידוע,
    /// או כששניהם עובדים בארגון ורק אצל מי שנמחק הארגון ידוע.
    /// "קשר אחרון" הוא המאוחר מבין השניים, כי הפעולות של שניהם עוברות.
    /// </summary>
    private static Person Combine(Person kept, Person removed, DateTimeOffset now)
    {
        var takeAffiliation =
            kept.Affiliation is null
            || (
                kept.Affiliation == PersonAffiliation.Employee
                && kept.OrganizationId is null
                && removed.Affiliation == PersonAffiliation.Employee
            );
        var keepsNextAction = kept.NextAction is not null || kept.NextActionAt is not null;

        return kept with
        {
            Affiliation = takeAffiliation ? removed.Affiliation : kept.Affiliation,
            OrganizationId = takeAffiliation ? removed.OrganizationId : kept.OrganizationId,
            Title = kept.Title ?? removed.Title,
            Phone = kept.Phone ?? removed.Phone,
            Email = kept.Email ?? removed.Email,
            LinkedIn = kept.LinkedIn ?? removed.LinkedIn,
            Notes = JoinNotes(kept.Notes, removed.Notes),
            LastContactAt = Later(kept.LastContactAt, removed.LastContactAt),
            NextAction = keepsNextAction ? kept.NextAction : removed.NextAction,
            NextActionAt = keepsNextAction ? kept.NextActionAt : removed.NextActionAt,
            UpdatedAt = now,
        };
    }

    private static Organization Combine(
        Organization kept,
        Organization removed,
        DateTimeOffset now
    ) =>
        kept with
        {
            Website = kept.Website ?? removed.Website,
            CareersUrl = kept.CareersUrl ?? removed.CareersUrl,
            LinkedIn = kept.LinkedIn ?? removed.LinkedIn,
            Industry = kept.Industry ?? removed.Industry,
            Phone = kept.Phone ?? removed.Phone,
            Email = kept.Email ?? removed.Email,
            Notes = JoinNotes(kept.Notes, removed.Notes),
            UpdatedAt = now,
        };

    private static Dictionary<string, string[]>? Validate(MergeRequest request)
    {
        var errors = new Dictionary<string, string[]>();
        if (request.KeepId is null)
            errors["keepId"] = ["חובה לבחור מה נשאר"];
        if (request.RemoveId is null)
            errors["removeId"] = ["חובה לבחור מה נמחק"];
        else if (request.RemoveId == request.KeepId)
            errors["removeId"] = ["אי אפשר למזג פריט עם עצמו"];
        return errors.Count > 0 ? errors : null;
    }

    /// <summary>שתי ההערות, עם שורה ריקה ביניהן. אחת מהן אם השנייה ריקה, או אם הן זהות.</summary>
    private static string? JoinNotes(string? kept, string? removed) =>
        (Text.Clean(kept), Text.Clean(removed)) switch
        {
            (null, var other) => other,
            (var own, null) => own,
            (var own, var other) when own == other => own,
            (var own, var other) => $"{own}\n\n{other}",
        };

    private static DateOnly? Later(DateOnly? a, DateOnly? b) =>
        a is null ? b
        : b is null ? a
        : a > b ? a
        : b;
}
