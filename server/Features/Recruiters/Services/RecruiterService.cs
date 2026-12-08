using Server.Common;
using Server.Features.Organizations.Services;
using Server.Features.Recruiters.Contracts;
using Server.Features.Recruiters.Data;
using Server.Features.Recruiters.Entities;

namespace Server.Features.Recruiters.Services;

public class RecruiterService : IRecruiterService
{
    private readonly IRecruiterRepository _repository;
    private readonly OrganizationLinks _links;
    private readonly TimeProvider _time;

    public RecruiterService(
        IRecruiterRepository repository,
        OrganizationLinks links,
        TimeProvider time
    )
    {
        _repository = repository;
        _links = links;
        _time = time;
    }

    public Task<IReadOnlyList<Recruiter>> GetAllAsync() => _repository.GetAllAsync();

    public Task<Recruiter?> GetByIdAsync(Guid id) => _repository.GetByIdAsync(id);

    public async Task<Result<Recruiter>> CreateAsync(RecruiterRequest request)
    {
        var errors = await ValidateAsync(request, null);
        if (errors.Count > 0)
            return Result<Recruiter>.Invalid(errors);

        var now = _time.GetUtcNow();
        var recruiter = await ApplyAsync(
            new Recruiter
            {
                Id = Guid.NewGuid(),
                Name = "",
                CreatedAt = now,
            },
            request,
            now
        );

        await _repository.AddAsync(recruiter);
        return Result<Recruiter>.Success(recruiter);
    }

    public async Task<Result<Recruiter>> UpdateAsync(Guid id, RecruiterRequest request)
    {
        var existing = await _repository.GetByIdAsync(id);
        if (existing is null)
            return Result<Recruiter>.NotFound();

        var errors = await ValidateAsync(request, id);
        if (errors.Count > 0)
            return Result<Recruiter>.Invalid(errors);

        var updated = await ApplyAsync(existing, request, _time.GetUtcNow());
        return await _repository.UpdateAsync(updated)
            ? Result<Recruiter>.Success(updated)
            : Result<Recruiter>.NotFound();
    }

    public Task<bool> DeleteAsync(Guid id) => _repository.DeleteAsync(id);

    /// <summary>
    /// מעתיק את הבקשה (אחרי בדיקה) לאיש הקשר. ביצירה ובעדכון זה אותו דבר.
    /// מגייסת בחברת השמה מקושרת לחברת השמה בלבד; כל השאר מקושרים לחברה בלבד.
    /// </summary>
    private async Task<Recruiter> ApplyAsync(
        Recruiter recruiter,
        RecruiterRequest request,
        DateTimeOffset now
    )
    {
        var kind = request.Kind!.Value;
        var isAgency = kind == RecruiterKind.Agency;

        return recruiter with
        {
            Name = request.Name!.Trim(),
            Kind = kind,
            AgencyId = isAgency
                ? await _links.ResolveAgencyAsync(request.AgencyId, request.AgencyName)
                : null,
            CompanyId = isAgency
                ? null
                : await _links.ResolveCompanyAsync(request.CompanyId, request.CompanyName),
            Title = Text.Clean(request.Title),
            Phone = Text.Clean(request.Phone),
            Email = Text.Clean(request.Email),
            LinkedIn = Text.Clean(request.LinkedIn),
            Notes = Text.Clean(request.Notes),
            NextAction = Text.Clean(request.NextAction),
            NextActionAt = request.NextActionAt,
            UpdatedAt = now,
        };
    }

    private async Task<Dictionary<string, string[]>> ValidateAsync(
        RecruiterRequest request,
        Guid? id
    )
    {
        var errors = new Dictionary<string, string[]>();

        Text.ValidateName(errors, "name", request.Name, Recruiter.MaxNameLength);

        if (request.Kind is null)
            errors["kind"] = ["חובה לבחור סוג"];

        if (request.Kind == RecruiterKind.Agency)
        {
            if (!OrganizationLinks.HasValue(request.AgencyId, request.AgencyName))
                errors["agencyId"] = ["חובה לבחור חברת השמה"];
            else
                await _links.ValidateAgencyAsync(errors, request.AgencyId, request.AgencyName);
        }
        else
        {
            await _links.ValidateCompanyAsync(errors, request.CompanyId, request.CompanyName);
        }

        if (Text.Clean(request.Email) is { } email && !email.Contains('@'))
            errors["email"] = ["כתובת מייל לא תקינה"];

        Text.ValidateUrl(errors, "linkedIn", request.LinkedIn);

        if (!errors.ContainsKey("linkedIn") && Text.Clean(request.LinkedIn) is { } linkedIn)
        {
            var key = ProfileKey(linkedIn);
            var all = await _repository.GetAllAsync();
            var duplicate = all.FirstOrDefault(other =>
                other.Id != id && other.LinkedIn is { } link && ProfileKey(link) == key
            );
            if (duplicate is not null)
                errors["linkedIn"] = [$"הפרופיל הזה כבר שייך ל־{duplicate.Name}"];
        }

        return errors;
    }

    /// <summary>
    /// אותו פרופיל נכתב בכמה צורות: עם או בלי www, / בסוף, פרמטרים אחרי ?.
    /// משווים רק את הכתובת עצמה, בלי הבדל בין אותיות גדולות וקטנות.
    /// </summary>
    private static string ProfileKey(string url)
    {
        var withoutQuery = url.Split('?', '#')[0].Trim().TrimEnd('/').ToLowerInvariant();
        var withoutScheme = withoutQuery.Replace("https://", "").Replace("http://", "");
        return withoutScheme.StartsWith("www.") ? withoutScheme[4..] : withoutScheme;
    }
}
