using Server.Common;
using Server.Contracts;
using Server.Data;
using Server.Models;

namespace Server.Services;

public class ApplicationService : IApplicationService
{
    private readonly IApplicationRepository _repository;
    private readonly IRecruiterRepository _recruiters;
    private readonly ICatalogRepository<Platform> _platforms;
    private readonly ICatalogRepository<Company> _companies;
    private readonly CatalogLinks _links;
    private readonly TimeProvider _time;

    public ApplicationService(
        IApplicationRepository repository,
        IRecruiterRepository recruiters,
        ICatalogRepository<Platform> platforms,
        ICatalogRepository<Company> companies,
        CatalogLinks links,
        TimeProvider time
    )
    {
        _repository = repository;
        _recruiters = recruiters;
        _platforms = platforms;
        _companies = companies;
        _links = links;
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

        var errors = await ValidateAsync(details);
        if (errors.Count > 0)
            return Result<JobApplication>.Invalid(errors);

        var now = _time.GetUtcNow();
        // בלי סטטוס בבקשה, משרה חדשה מתחילה כ"הוגש", כמו קודם
        var status = request.Status ?? ApplicationStatus.Applied;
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
        return Result<JobApplication>.Success(await WithCompanyNameAsync(application));
    }

    public async Task<Result<JobApplication>> UpdateAsync(
        Guid id,
        ApplicationDetailsRequest request
    )
    {
        var errors = await ValidateAsync(request);
        if (errors.Count > 0)
            return Result<JobApplication>.Invalid(errors);

        var existing = await _repository.GetByIdAsync(id);
        if (existing is null)
            return Result<JobApplication>.NotFound();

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
            CompanyId = await _links.ResolveCompanyAsync(details.CompanyId, details.CompanyName),
            Role = details.Role!.Trim(),
            AppliedAt = appliedAt,
            AppliedTime = details.AppliedTime,
            PlatformId = details.PlatformId,
            AgencyId = await _links.ResolveAgencyAsync(details.AgencyId, details.AgencyName),
            Url = Clean(details.Url),
            Salary = Clean(details.Salary),
            NextAction = Clean(details.NextAction),
            NextActionAt = details.NextActionAt,
            Notes = Clean(details.Notes),
            Contacts = (details.Contacts ?? [])
                .Select(c => new ApplicationContact
                {
                    ApplicationId = application.Id,
                    RecruiterId = c.RecruiterId!.Value,
                    IsChannel = c.IsChannel,
                })
                .ToList(),
            UpdatedAt = now,
        };

    private async Task<JobApplication> WithCompanyNameAsync(JobApplication application) =>
        application with
        {
            CompanyName = application.CompanyId is { } id
                ? (await _companies.GetByIdAsync(id))?.Name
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
            ? Result<JobApplication>.Success(await WithCompanyNameAsync(application))
            : Result<JobApplication>.NotFound();
    }

    private async Task<Dictionary<string, string[]>> ValidateAsync(
        ApplicationDetailsRequest request
    )
    {
        var errors = new Dictionary<string, string[]>();

        ValidateName(errors, "role", request.Role, "תפקיד");
        await _links.ValidateCompanyAsync(errors, request.CompanyId, request.CompanyName);
        await _links.ValidateAgencyAsync(errors, request.AgencyId, request.AgencyName);

        if (request.PlatformId is { } platformId && !await _platforms.ExistsAsync(platformId))
            errors["platformId"] = ["הפלטפורמה לא נמצאה. ייתכן שנמחקה"];

        var contacts = request.Contacts ?? [];
        if (contacts.Any(c => c.RecruiterId is null))
            errors["contacts"] = ["חסר איש קשר"];
        else if (contacts.Select(c => c.RecruiterId).Distinct().Count() != contacts.Count)
            errors["contacts"] = ["אותו איש קשר מופיע פעמיים"];
        else if (contacts.Count(c => c.IsChannel) > 1)
            errors["contacts"] = ["רק איש קשר אחד יכול להיות הערוץ"];
        else
        {
            foreach (var contact in contacts)
            {
                if (!await _recruiters.ExistsAsync(contact.RecruiterId!.Value))
                {
                    errors["contacts"] = ["איש הקשר לא נמצא. ייתכן שנמחק"];
                    break;
                }
            }
        }

        return errors;
    }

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
