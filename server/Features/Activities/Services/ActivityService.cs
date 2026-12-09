using Server.Common;
using Server.Features.Activities.Contracts;
using Server.Features.Activities.Data;
using Server.Features.Activities.Entities;
using Server.Features.Applications.Data;
using Server.Features.Applications.Entities;
using Server.Features.Catalogs.Data;
using Server.Features.Organizations.Entities;
using Server.Features.People.Data;
using Server.Features.People.Entities;

namespace Server.Features.Activities.Services;

public class ActivityService : IActivityService
{
    /// <summary>סטטוסים שבהם עוד לא שלחתי קורות חיים. "שלחתי קו״ח" מעביר מהם ל"הוגש".</summary>
    private static readonly HashSet<ApplicationStatus> NotSubmitted =
    [
        ApplicationStatus.NotApplied,
        ApplicationStatus.RecruiterOutreach,
        ApplicationStatus.NotRelevant,
    ];

    private readonly IActivityRepository _repository;
    private readonly IPersonRepository _people;
    private readonly IApplicationRepository _applications;
    private readonly ICatalogRepository<Organization> _organizations;
    private readonly TimeProvider _time;

    public ActivityService(
        IActivityRepository repository,
        IPersonRepository people,
        IApplicationRepository applications,
        ICatalogRepository<Organization> organizations,
        TimeProvider time
    )
    {
        _repository = repository;
        _people = people;
        _applications = applications;
        _organizations = organizations;
        _time = time;
    }

    public Task<IReadOnlyList<Activity>> GetAllAsync() => _repository.GetAllAsync();

    public async Task<Result<ActivityResponse>> CreateAsync(ActivityRequest request)
    {
        var errors = await ValidateAsync(request);
        if (errors.Count > 0)
            return Result<ActivityResponse>.Invalid(errors);

        var now = _time.GetUtcNow();
        var activity = Apply(new Activity { Id = Guid.NewGuid(), CreatedAt = now }, request, now);

        var people = await UpdatedPeopleAsync(null, activity, request.NextAction, now);
        if (people is null)
            return Invalid("personId", "האדם לא נמצא. ייתכן שנמחק");

        var application = await SubmittedApplicationAsync(activity, now);

        await _repository.AddAsync(activity, people, application);
        return Result<ActivityResponse>.Success(new(activity, new(people, application)));
    }

    public async Task<Result<ActivityResponse>> UpdateAsync(Guid id, ActivityRequest request)
    {
        var errors = await ValidateAsync(request);
        if (errors.Count > 0)
            return Result<ActivityResponse>.Invalid(errors);

        var existing = await _repository.GetByIdAsync(id);
        if (existing is null)
            return Result<ActivityResponse>.NotFound();

        var now = _time.GetUtcNow();
        var updated = Apply(existing, request, now);

        var people = await UpdatedPeopleAsync(existing, updated, request.NextAction, now);
        if (people is null)
            return Invalid("personId", "האדם לא נמצא. ייתכן שנמחק");

        // הסטטוס מתעדכן רק כשהפעולה הפכה עכשיו ל"שלחתי קו״ח" על המשרה הזו, ולא בכל עריכה
        var becameSentCv =
            existing.Type != ActivityType.SentCv || existing.ApplicationId != updated.ApplicationId;
        var application = becameSentCv ? await SubmittedApplicationAsync(updated, now) : null;

        return await _repository.UpdateAsync(updated, people, application)
            ? Result<ActivityResponse>.Success(new(updated, new(people, application)))
            : Result<ActivityResponse>.NotFound();
    }

    /// <summary>מוחק את הפעולה, ומחשב מחדש את "קשר אחרון" של האדם מהפעולות שנשארו.</summary>
    public async Task<Result<ActivityChanges>> DeleteAsync(Guid id)
    {
        var existing = await _repository.GetByIdAsync(id);
        if (existing is null)
            return Result<ActivityChanges>.NotFound();

        var people = new List<Person>();
        if (existing.PersonId is { } personId && await _people.GetByIdAsync(personId) is { } person)
        {
            people.Add(
                person with
                {
                    LastContactAt = await _repository.LatestDateAsync(personId, id),
                    UpdatedAt = _time.GetUtcNow(),
                }
            );
        }

        return await _repository.DeleteAsync(id, people)
            ? Result<ActivityChanges>.Success(new(people, null))
            : Result<ActivityChanges>.NotFound();
    }

    private Activity Apply(Activity activity, ActivityRequest request, DateTimeOffset now) =>
        activity with
        {
            Type = request.Type!.Value,
            Date = request.Date ?? AppTimeZone.Today(_time),
            Time = request.Time,
            Channel = request.Channel,
            Summary = Clean(request.Summary),
            PersonId = request.PersonId,
            ApplicationId = request.ApplicationId,
            OrganizationId = request.OrganizationId,
            UpdatedAt = now,
        };

    /// <summary>
    /// האנשים שצריך לעדכן: האדם של הפעולה, ובעדכון שהחליף אדם גם האדם הקודם.
    /// "קשר אחרון" הוא התאריך המאוחר בפעולות של האדם. הפעולה הבאה מתעדכנת רק כשהבקשה כוללת אותה.
    /// null אם האדם של הפעולה לא נמצא.
    /// </summary>
    private async Task<List<Person>?> UpdatedPeopleAsync(
        Activity? existing,
        Activity activity,
        NextActionUpdate? nextAction,
        DateTimeOffset now
    )
    {
        var people = new List<Person>();

        if (activity.PersonId is { } personId)
        {
            var person = await _people.GetByIdAsync(personId);
            if (person is null)
                return null;

            var latest = await _repository.LatestDateAsync(personId, existing?.Id);
            people.Add(
                person with
                {
                    LastContactAt = Later(latest, activity.Date),
                    NextAction = nextAction is null ? person.NextAction : Clean(nextAction.Action),
                    NextActionAt = nextAction is null ? person.NextActionAt : nextAction.At,
                    UpdatedAt = now,
                }
            );
        }

        if (
            existing?.PersonId is { } previousId
            && previousId != activity.PersonId
            && await _people.GetByIdAsync(previousId) is { } previous
        )
        {
            people.Add(
                previous with
                {
                    LastContactAt = await _repository.LatestDateAsync(previousId, existing.Id),
                    UpdatedAt = now,
                }
            );
        }

        return people;
    }

    /// <summary>"שלחתי קו״ח" על משרה שעוד לא הוגשה מעביר אותה ל"הוגש". אחרת null.</summary>
    private async Task<JobApplication?> SubmittedApplicationAsync(
        Activity activity,
        DateTimeOffset now
    )
    {
        if (activity.Type != ActivityType.SentCv || activity.ApplicationId is not { } applicationId)
            return null;

        var application = await _applications.GetByIdAsync(applicationId);
        if (application is null || !NotSubmitted.Contains(application.Status))
            return null;

        return application with
        {
            Status = ApplicationStatus.Applied,
            History = [.. application.History, new StatusChange(ApplicationStatus.Applied, now)],
            UpdatedAt = now,
        };
    }

    private static DateOnly Later(DateOnly? a, DateOnly b) => a is { } date && date > b ? date : b;

    private async Task<Dictionary<string, string[]>> ValidateAsync(ActivityRequest request)
    {
        var errors = new Dictionary<string, string[]>();

        if (request.Type is null)
            errors["type"] = ["חובה לבחור סוג פעולה"];

        var summary = Clean(request.Summary);
        if (summary is null && request.Type == ActivityType.Other)
            errors["summary"] = ["בפעולה מסוג \"אחר\" חובה לכתוב מה היה"];
        else if (summary?.Length > Activity.MaxSummaryLength)
            errors["summary"] = [$"התקציר ארוך מדי, עד {Activity.MaxSummaryLength} תווים"];

        if (request.PersonId is { } personId && !await _people.ExistsAsync(personId))
            errors["personId"] = ["האדם לא נמצא. ייתכן שנמחק"];

        if (
            request.ApplicationId is { } applicationId
            && !await _applications.ExistsAsync(applicationId)
        )
            errors["applicationId"] = ["המשרה לא נמצאה. ייתכן שנמחקה"];

        if (
            request.OrganizationId is { } organizationId
            && !await _organizations.ExistsAsync(organizationId)
        )
            errors["organizationId"] = ["הארגון לא נמצא. ייתכן שנמחק"];

        return errors;
    }

    private static Result<ActivityResponse> Invalid(string field, string message) =>
        Result<ActivityResponse>.Invalid(new Dictionary<string, string[]> { [field] = [message] });

    private static string? Clean(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
