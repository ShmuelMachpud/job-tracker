using Server.Common;
using Server.Features.Activities.Contracts;
using Server.Features.Activities.Entities;
using Server.Features.Activities.Services;
using Server.Features.Applications.Contracts;
using Server.Features.Applications.Data;
using Server.Features.Applications.Entities;
using Server.Features.Catalogs.Data;
using Server.Features.Catalogs.Entities;
using Server.Features.Organizations.Entities;
using Server.Features.Organizations.Services;
using Server.Features.People.Data;

namespace Server.Features.Applications.Services;

public class ApplicationService : IApplicationService
{
    private readonly IApplicationRepository _repository;
    private readonly IPersonRepository _people;
    private readonly ICatalogRepository<Platform> _platforms;
    private readonly ICatalogRepository<Organization> _organizations;
    private readonly OrganizationLinks _links;
    private readonly IActivityService _activities;
    private readonly TimeProvider _time;

    public ApplicationService(
        IApplicationRepository repository,
        IPersonRepository people,
        ICatalogRepository<Platform> platforms,
        ICatalogRepository<Organization> organizations,
        OrganizationLinks links,
        IActivityService activities,
        TimeProvider time
    )
    {
        _repository = repository;
        _people = people;
        _platforms = platforms;
        _organizations = organizations;
        _links = links;
        _activities = activities;
        _time = time;
    }

    public Task<IReadOnlyList<JobApplication>> GetAllAsync() => _repository.GetAllAsync();

    public Task<JobApplication?> GetByIdAsync(Guid id) => _repository.GetByIdAsync(id);

    public async Task<Result<JobApplication>> CreateAsync(CreateApplicationRequest request)
    {
        if (request.Details is not { } details)
        {
            return Result<JobApplication>.Invalid(
                new Dictionary<string, string[]> { ["details"] = ["חסרים פרטי המשרה"] }
            );
        }

        // בלי סטטוס בבקשה, משרה חדשה מתחילה כ"הוגש", כמו קודם. פנייה של מגייסת מתחילה כ"פנייה ממגייסת"
        var status = request.Status
            ?? (
                details.PostingKind == PostingKind.Outreach
                    ? ApplicationStatus.RecruiterOutreach
                    : ApplicationStatus.Applied
            );

        var errors = await ValidateAsync(details, status);
        if (details.PostingKind == PostingKind.Outreach && Clean(request.OutreachSummary) is null)
            errors["outreachSummary"] = ["חובה לכתוב סיכום של הפנייה"];
        if (errors.Count > 0)
            return Result<JobApplication>.Invalid(errors);

        var now = _time.GetUtcNow();
        var appliedAt = details.AppliedAt ?? AppTimeZone.Today(_time);

        var id = Guid.NewGuid();
        var application = await ApplyAsync(
            new JobApplication
            {
                Id = id,
                Role = "",
                Status = status,
                History =
                [
                    new StatusChange(status, FirstEntryAt(appliedAt, details.AppliedTime, now)),
                ],
                CreatedAt = now,
            },
            details,
            appliedAt,
            now
        );

        await _repository.AddAsync(application);

        if (application.PostingKind == PostingKind.Outreach)
            await LogOutreachAsync(application, request.OutreachSummary!);

        if (application.Status == ApplicationStatus.Applied)
            await LogSentCvAsync(application);

        return Result<JobApplication>.Success(await WithEmployerNameAsync(application));
    }

    /// <summary>
    /// ההודעה של המגייסת נרשמת כפעולה "קיבלתי הודעה" בלינקדאין, מולה ועל המשרה, בתאריך הפנייה.
    /// כך "קשר אחרון" שלה מתעדכן, והפנייה מופיעה גם בעמוד המשרה.
    /// </summary>
    private async Task LogOutreachAsync(JobApplication application, string summary)
    {
        var personId = application.People.First(p => p.Role == JobRole.Recruiter).PersonId;
        await _activities.CreateAsync(
            new ActivityRequest(
                ActivityType.ReceivedMessage,
                application.AppliedAt,
                application.AppliedTime,
                ActivityChannel.LinkedIn,
                summary,
                personId,
                application.Id,
                null,
                null
            )
        );
    }

    /// <summary>
    /// משרה שנוספה ישר כ"הוגש": ההגשה נרשמת כפעולה "שלחתי קו״ח" על המשרה, בתאריך ההגשה,
    /// כדי שתיספר ביעדים במסך הראשי. הארגון הוא החברה המעסיקה, והערוץ לפי דרך ההגשה.
    /// </summary>
    private async Task LogSentCvAsync(JobApplication application)
    {
        await _activities.CreateAsync(
            new ActivityRequest(
                ActivityType.SentCv,
                application.AppliedAt,
                application.AppliedTime,
                ChannelOf(application.ApplyMethod),
                null,
                null,
                application.Id,
                application.EmployerId,
                null
            )
        );
    }

    /// <summary>הגשה באתר חיצוני, או בלי דרך הגשה: הערוץ לא ידוע.</summary>
    private static ActivityChannel? ChannelOf(ApplyMethod? method) =>
        method switch
        {
            ApplyMethod.EasyApply or ApplyMethod.LinkedInMessage => ActivityChannel.LinkedIn,
            ApplyMethod.WhatsApp => ActivityChannel.WhatsApp,
            ApplyMethod.Email => ActivityChannel.Email,
            _ => null,
        };

    public async Task<Result<JobApplication>> UpdateAsync(
        Guid id,
        ApplicationDetailsRequest request
    )
    {
        var existing = await _repository.GetByIdAsync(id);
        if (existing is null)
            return Result<JobApplication>.NotFound();

        var errors = await ValidateAsync(request, existing.Status);
        if (errors.Count > 0)
            return Result<JobApplication>.Invalid(errors);

        var appliedAt = request.AppliedAt ?? existing.AppliedAt;
        var updated = await ApplyAsync(
            existing with
            {
                History = WithFirstEntryAt(
                    existing.History,
                    FirstEntryAt(appliedAt, request.AppliedTime, existing.CreatedAt)
                ),
            },
            request,
            appliedAt,
            _time.GetUtcNow()
        );

        return await SaveAsync(updated);
    }

    public async Task<Result<JobApplication>> ChangeStatusAsync(
        Guid id,
        ChangeStatusRequest request
    )
    {
        if (request.Status is not { } newStatus)
        {
            return Result<JobApplication>.Invalid(
                new Dictionary<string, string[]> { ["status"] = ["חובה לבחור סטטוס"] }
            );
        }

        var existing = await _repository.GetByIdAsync(id);
        if (existing is null)
            return Result<JobApplication>.NotFound();

        // אותו סטטוס: אין שינוי, ולא רושמים היסטוריה כפולה
        if (existing.Status == newStatus)
            return Result<JobApplication>.Success(existing);

        var now = _time.GetUtcNow();
        var updated = existing with
        {
            Status = newStatus,
            History = [.. existing.History, new StatusChange(newStatus, now)],
            UpdatedAt = now,
        };

        return await SaveAsync(updated);
    }

    public async Task<Result<JobApplication>> SetNextActionAsync(Guid id, NextActionUpdate request)
    {
        var existing = await _repository.GetByIdAsync(id);
        if (existing is null)
            return Result<JobApplication>.NotFound();

        var updated = existing with
        {
            NextAction = Clean(request.Action),
            NextActionAt = request.At,
            UpdatedAt = _time.GetUtcNow(),
        };

        return await SaveAsync(updated);
    }

    public Task<bool> DeleteAsync(Guid id) => _repository.DeleteAsync(id);

    /// <summary>מעתיק את הפרטים (אחרי בדיקה) למשרה. ביצירה ובעדכון זה אותו דבר.</summary>
    private async Task<JobApplication> ApplyAsync(
        JobApplication application,
        ApplicationDetailsRequest details,
        DateOnly appliedAt,
        DateTimeOffset now
    ) =>
        application with
        {
            EmployerId = await _links.ResolveEmployerAsync(
                details.EmployerId,
                details.EmployerName
            ),
            // בפנייה התפקיד לא תמיד ידוע. כמו במודעה שלא חשפה אותו, נרשם "לא צוין"
            Role = Clean(details.Role) ?? NotSpecified,
            AppliedAt = appliedAt,
            AppliedTime = details.AppliedTime,
            PlatformId = details.PlatformId,
            AgencyId = await _links.ResolveAgencyAsync(details.AgencyId, details.AgencyName),
            Publisher = details.Publisher,
            Url = Clean(details.Url),
            PostingKind = details.PostingKind,
            ApplyMethod = details.ApplyMethod,
            ApplyUrl =
                details.ApplyMethod == ApplyMethod.ExternalSite ? Clean(details.ApplyUrl) : null,
            AppliedTo = IsMessage(details.ApplyMethod) ? Clean(details.AppliedTo) : null,
            Location = Clean(details.Location),
            WorkMode = details.WorkMode,
            Description = Clean(details.Description),
            Salary = Clean(details.Salary),
            NextAction = Clean(details.NextAction),
            NextActionAt = details.NextActionAt,
            Notes = Clean(details.Notes),
            People = (details.People ?? [])
                .Select(p => new JobPerson
                {
                    ApplicationId = application.Id,
                    PersonId = p.PersonId!.Value,
                    Role = p.Role!.Value,
                })
                .ToList(),
            UpdatedAt = now,
        };

    private async Task<JobApplication> WithEmployerNameAsync(JobApplication application) =>
        application with
        {
            EmployerName = application.EmployerId is { } id
                ? (await _organizations.GetByIdAsync(id))?.Name
                : null,
        };

    /// <summary>
    /// מתי לרשום את הסטטוס הראשון בהיסטוריה.
    /// עם שעת הגשה: התאריך והשעה שנרשמו.
    /// בלי שעה, משרה שנוספה באיחור (למשל בייבוא) מקבלת את תאריך ההגשה בחצות (UTC). האתר מזהה רשומה כזו
    /// לפי זה שהיא מוקדמת מיצירת המשרה ואין שעת הגשה, ומציג רק תאריך.
    /// אחרת, הרגע שבו המשרה נוספה.
    /// </summary>
    private static DateTimeOffset FirstEntryAt(
        DateOnly appliedAt,
        TimeOnly? appliedTime,
        DateTimeOffset createdAt
    )
    {
        if (appliedTime is { } time)
            return AppTimeZone.At(appliedAt, time);

        return appliedAt < AppTimeZone.DateOf(createdAt)
            ? new DateTimeOffset(appliedAt.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero)
            : createdAt;
    }

    private static IReadOnlyList<StatusChange> WithFirstEntryAt(
        IReadOnlyList<StatusChange> history,
        DateTimeOffset at
    ) => history.Count == 0 ? history : [history[0] with { At = at }, .. history.Skip(1)];

    private async Task<Result<JobApplication>> SaveAsync(JobApplication application)
    {
        var saved = await _repository.UpdateAsync(application);
        return saved
            ? Result<JobApplication>.Success(await WithEmployerNameAsync(application))
            : Result<JobApplication>.NotFound();
    }

    private async Task<Dictionary<string, string[]>> ValidateAsync(
        ApplicationDetailsRequest request,
        ApplicationStatus status
    )
    {
        var errors = new Dictionary<string, string[]>();

        if (request.PostingKind != PostingKind.Outreach || Clean(request.Role) is not null)
            ValidateName(errors, "role", request.Role, "תפקיד");
        await _links.ValidateEmployerAsync(errors, request.EmployerId, request.EmployerName);
        await _links.ValidateAgencyAsync(errors, request.AgencyId, request.AgencyName);

        Platform? platform = null;
        if (request.PlatformId is { } platformId)
        {
            platform = await _platforms.GetByIdAsync(platformId);
            if (platform is null)
                errors["platformId"] = ["הפלטפורמה לא נמצאה. ייתכן שנמחקה"];
        }

        ValidatePosting(errors, request, status, platform);
        ValidatePublisher(errors, request);

        var people = request.People ?? [];
        if (people.Any(p => p.PersonId is null))
            errors["people"] = ["חסר איש קשר"];
        else if (people.Any(p => p.Role is null))
            errors["people"] = ["חסר תפקיד במשרה"];
        else if (people.Select(p => p.PersonId).Distinct().Count() != people.Count)
            errors["people"] = ["אותו איש קשר מופיע פעמיים"];
        else
        {
            foreach (var person in people)
            {
                if (!await _people.ExistsAsync(person.PersonId!.Value))
                {
                    errors["people"] = ["איש הקשר לא נמצא. ייתכן שנמחק"];
                    break;
                }
            }
        }

        return errors;
    }

    /// <summary>
    /// החוקים של כל סוג משרה בלינקדאין (ראו docs/spec-sources-recruiters.md):
    /// מודעה: קישור, חברה, והגשה ב־Easy Apply או באתר חיצוני.
    /// פוסט: קישור ומפרסם (אדם בתפקיד "מפרסם"), והגשה בכל דרך חוץ מ־Easy Apply.
    /// פנייה: המגייסת שפנתה (אדם בתפקיד "מגייס"). דרך ההגשה ממולאת רק כשבאמת שולחים קורות חיים.
    /// דרך הגשה חובה כשהמשרה כבר הוגשה.
    /// </summary>
    private static void ValidatePosting(
        Dictionary<string, string[]> errors,
        ApplicationDetailsRequest request,
        ApplicationStatus status,
        Platform? platform
    )
    {
        if (Clean(request.ApplyUrl) is { } applyUrl && !Text.IsWebUrl(applyUrl))
            errors["applyUrl"] = ["קישור לא תקין. צריך כתובת מלאה שמתחילה ב־https://"];

        if (request.PostingKind is not { } kind)
            return;

        if (platform is not null && platform.Template != PlatformTemplate.LinkedIn)
        {
            errors["postingKind"] =
            [
                "סוג משרה (מודעה, פוסט, פנייה) מתאים רק לפלטפורמה בתבנית לינקדאין",
            ];
            return;
        }

        var people = request.People ?? [];
        var hasPublisher = people.Any(p => p.Role == JobRole.Publisher);
        var hasRecruiter = people.Any(p => p.Role == JobRole.Recruiter);
        var applied =
            status
            is not (
                ApplicationStatus.NotApplied
                or ApplicationStatus.RecruiterOutreach
                or ApplicationStatus.NotRelevant
            );

        switch (kind)
        {
            case PostingKind.Listing:
                if (Clean(request.Url) is null)
                    errors["url"] = ["חובה להדביק את הקישור למודעה"];
                if (!OrganizationLinks.HasValue(request.EmployerId, request.EmployerName))
                    errors["employerId"] = ["במודעה חובה למלא חברה"];
                if (
                    request.ApplyMethod
                    is not (null or ApplyMethod.EasyApply or ApplyMethod.ExternalSite)
                )
                    errors["applyMethod"] = ["במודעה מגישים ב־Easy Apply או באתר חיצוני"];
                break;

            case PostingKind.Post:
                if (Clean(request.Url) is null)
                    errors["url"] = ["חובה להדביק את הקישור לפוסט"];
                if (!hasPublisher)
                    errors["people"] = ["חובה לבחור את מפרסם הפוסט"];
                if (request.ApplyMethod == ApplyMethod.EasyApply)
                    errors["applyMethod"] = ["Easy Apply קיים רק במודעות"];
                break;

            case PostingKind.Outreach:
                if (!hasRecruiter)
                    errors["people"] = ["חובה לבחור את המגייסת שפנתה"];
                break;
        }

        if (applied && kind != PostingKind.Outreach && request.ApplyMethod is null)
            errors.TryAdd("applyMethod", ["חובה לבחור איך הגשת"]);
    }

    /// <summary>
    /// המפרסם צריך להתאים לשאר הפרטים: "אדם" אם ורק אם יש במשרה אדם בתפקיד "מפרסם",
    /// והחברה או חברת ההשמה רק כשהן נבחרו.
    /// </summary>
    private static void ValidatePublisher(
        Dictionary<string, string[]> errors,
        ApplicationDetailsRequest request
    )
    {
        var hasPublisherPerson = (request.People ?? []).Any(p => p.Role == JobRole.Publisher);

        if (hasPublisherPerson && request.Publisher != JobPublisher.Person)
            errors["publisher"] = ["יש במשרה אדם בתפקיד מפרסם, ולכן המפרסם הוא אדם"];
        else if (request.Publisher == JobPublisher.Person && !hasPublisherPerson)
            errors["publisher"] = ["בחר מי מהאנשים במשרה פרסם אותה, בתפקיד מפרסם"];
        else if (
            request.Publisher == JobPublisher.Employer
            && !OrganizationLinks.HasValue(request.EmployerId, request.EmployerName)
        )
            errors["publisher"] = ["המפרסם הוא החברה, אבל לא נבחרה חברה"];
        else if (
            request.Publisher == JobPublisher.Agency
            && !OrganizationLinks.HasValue(request.AgencyId, request.AgencyName)
        )
            errors["publisher"] = ["המפרסם הוא חברת ההשמה, אבל לא נבחרה חברת השמה"];
    }

    /// <summary>הגשה בהודעה, בוואטסאפ או במייל: שומרים גם לאן נשלחו קורות החיים.</summary>
    private static bool IsMessage(ApplyMethod? method) =>
        method is ApplyMethod.LinkedInMessage or ApplyMethod.WhatsApp or ApplyMethod.Email;

    /// <summary>מה שנרשם כשהמודעה או הפנייה לא חשפו את התפקיד. האתר מציג במקומו "משרה בלי פרטים".</summary>
    private const string NotSpecified = "לא צוין";

    private static void ValidateName(
        Dictionary<string, string[]> errors,
        string field,
        string? value,
        string label
    )
    {
        if (string.IsNullOrWhiteSpace(value))
            errors[field] = [$"חובה למלא {label}"];
        else if (value.Trim().Length > JobApplication.MaxNameLength)
            errors[field] = [$"השדה {label} ארוך מדי, עד {JobApplication.MaxNameLength} תווים"];
    }

    // מחרוזת ריקה או רק רווחים נשמרת כ־null, ומסירים רווחים מהקצוות
    private static string? Clean(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
