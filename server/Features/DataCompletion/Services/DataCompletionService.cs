using Server.Common;
using Server.Features.Applications.Data;
using Server.Features.Applications.Entities;
using Server.Features.Catalogs.Data;
using Server.Features.Catalogs.Entities;
using Server.Features.DataCompletion.Contracts;
using Server.Features.Organizations.Entities;
using Server.Features.Organizations.Services;
using Server.Features.People.Data;
using Server.Features.People.Entities;

namespace Server.Features.DataCompletion.Services;

/// <summary>
/// כל תיקון משנה רק את השדה שנשלח, ובודק רק אותו. כך משרה ישנה שחסרים בה פרטים אחרים
/// (למשל דרך הגשה) לא נחסמת בגלל שדה שלא קשור לתיקון.
/// </summary>
public class DataCompletionService : IDataCompletionService
{
    private readonly IApplicationRepository _applications;
    private readonly IPersonRepository _people;
    private readonly ICatalogRepository<Platform> _platforms;
    private readonly ICatalogRepository<Organization> _organizations;
    private readonly OrganizationLinks _links;
    private readonly TimeProvider _time;

    public DataCompletionService(
        IApplicationRepository applications,
        IPersonRepository people,
        ICatalogRepository<Platform> platforms,
        ICatalogRepository<Organization> organizations,
        OrganizationLinks links,
        TimeProvider time
    )
    {
        _applications = applications;
        _people = people;
        _platforms = platforms;
        _organizations = organizations;
        _links = links;
        _time = time;
    }

    public async Task<Result<JobApplication>> FixJobAsync(Guid id, JobFixRequest request)
    {
        var existing = await _applications.GetByIdAsync(id);
        if (existing is null)
            return Result<JobApplication>.NotFound();

        var errors = await ValidateJobFixAsync(existing, request);
        if (errors.Count > 0)
            return Result<JobApplication>.Invalid(errors);

        var updated = await ApplyJobFixAsync(existing, request, _time.GetUtcNow());
        if (!await _applications.UpdateAsync(updated))
            return Result<JobApplication>.NotFound();

        return Result<JobApplication>.Success(await WithEmployerNameAsync(updated));
    }

    public async Task<Result<Person>> FixPersonAsync(Guid id, PersonFixRequest request)
    {
        var existing = await _people.GetByIdAsync(id);
        if (existing is null)
            return Result<Person>.NotFound();

        var errors = new Dictionary<string, string[]>();
        if (request.Affiliation is null)
            errors["affiliation"] = ["חובה לבחור איפה האדם נמצא"];
        else if (request.Affiliation == PersonAffiliation.Employee)
            await _links.ValidateOrganizationAsync(
                errors,
                request.OrganizationId,
                request.OrganizationName
            );
        if (errors.Count > 0)
            return Result<Person>.Invalid(errors);

        // ארגון נשמר רק לעובד בארגון, כמו בטופס האדם
        var updated = existing with
        {
            Affiliation = request.Affiliation,
            OrganizationId =
                request.Affiliation == PersonAffiliation.Employee
                    ? await _links.ResolveOrganizationAsync(
                        request.OrganizationId,
                        request.OrganizationName
                    )
                    : null,
            UpdatedAt = _time.GetUtcNow(),
        };

        return await _people.UpdateAsync(updated)
            ? Result<Person>.Success(updated)
            : Result<Person>.NotFound();
    }

    private async Task<Dictionary<string, string[]>> ValidateJobFixAsync(
        JobApplication job,
        JobFixRequest request
    )
    {
        var errors = new Dictionary<string, string[]>();

        await _links.ValidateEmployerAsync(errors, request.EmployerId, request.EmployerName);

        // סוג משרה (מודעה, פוסט, פנייה) קיים רק בפלטפורמה בתבנית לינקדאין, כמו בטופס המשרה
        if (request.PlatformId is { } platformId)
        {
            var platform = await _platforms.GetByIdAsync(platformId);
            if (platform is null)
                errors["platformId"] = ["הפלטפורמה לא נמצאה. ייתכן שנמחקה"];
            else if (job.PostingKind is not null && platform.Template != PlatformTemplate.LinkedIn)
                errors["platformId"] =
                [
                    "למשרה יש סוג (מודעה, פוסט או פנייה), שמתאים רק לפלטפורמה בתבנית לינקדאין",
                ];
        }

        Text.ValidateUrl(errors, "url", request.Url);

        if (request.Person is { } person)
        {
            if (person.PersonId is not { } personId)
                errors["person"] = ["חסר איש קשר"];
            else if (person.Role is null)
                errors["person"] = ["חסר תפקיד במשרה"];
            else if (job.People.Any(p => p.PersonId == personId))
                errors["person"] = ["האדם הזה כבר מקושר למשרה"];
            else if (!await _people.ExistsAsync(personId))
                errors["person"] = ["איש הקשר לא נמצא. ייתכן שנמחק"];
        }

        if (
            Text.Clean(request.ResolvedNoteLine) is { } line
            && WithoutLine(job.Notes, line) == job.Notes
        )
            errors["resolvedNoteLine"] = ["השורה כבר לא נמצאת בהערות. ייתכן שהן נערכו"];

        return errors;
    }

    private async Task<JobApplication> ApplyJobFixAsync(
        JobApplication job,
        JobFixRequest request,
        DateTimeOffset now
    )
    {
        var updated = job with { UpdatedAt = now };

        if (OrganizationLinks.HasValue(request.EmployerId, request.EmployerName))
            updated = updated with
            {
                EmployerId = await _links.ResolveEmployerAsync(
                    request.EmployerId,
                    request.EmployerName
                ),
            };

        if (request.PlatformId is { } platformId)
            updated = updated with { PlatformId = platformId };

        if (Text.Clean(request.Url) is { } url)
            updated = updated with { Url = url };

        if (request.Person is { PersonId: { } personId, Role: { } role })
            updated = updated with
            {
                People =
                [
                    .. job.People,
                    new JobPerson
                    {
                        ApplicationId = job.Id,
                        PersonId = personId,
                        Role = role,
                    },
                ],
                // אדם בתפקיד "מפרסם" הוא המפרסם של המשרה, כמו בטופס המשרה
                Publisher = role == JobRole.Publisher ? JobPublisher.Person : job.Publisher,
            };

        if (Text.Clean(request.ResolvedNoteLine) is { } line)
            updated = updated with { Notes = WithoutLine(job.Notes, line) };

        return updated;
    }

    /// <summary>
    /// ההערות בלי השורה הראשונה שזהה לשורה (בלי רווחים בקצוות). בלי שורות כאלה, ההערות כמו שהן.
    /// הערות שנשארו ריקות נשמרות כ־null.
    /// </summary>
    private static string? WithoutLine(string? notes, string line)
    {
        if (notes is null)
            return null;

        var lines = notes.Split('\n').ToList();
        var index = lines.FindIndex(l => l.Trim() == line);
        if (index < 0)
            return notes;

        lines.RemoveAt(index);
        return Text.Clean(string.Join('\n', lines));
    }

    private async Task<JobApplication> WithEmployerNameAsync(JobApplication application) =>
        application with
        {
            EmployerName = application.EmployerId is { } id
                ? (await _organizations.GetByIdAsync(id))?.Name
                : null,
        };
}
