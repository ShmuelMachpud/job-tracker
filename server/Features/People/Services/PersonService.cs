using Server.Common;
using Server.Features.Activities.Contracts;
using Server.Features.Organizations.Services;
using Server.Features.People.Contracts;
using Server.Features.People.Data;
using Server.Features.People.Entities;

namespace Server.Features.People.Services;

public class PersonService : IPersonService
{
    private readonly IPersonRepository _repository;
    private readonly OrganizationLinks _links;
    private readonly TimeProvider _time;

    public PersonService(IPersonRepository repository, OrganizationLinks links, TimeProvider time)
    {
        _repository = repository;
        _links = links;
        _time = time;
    }

    public Task<IReadOnlyList<Person>> GetAllAsync() => _repository.GetAllAsync();

    public Task<Person?> GetByIdAsync(Guid id) => _repository.GetByIdAsync(id);

    public async Task<Result<Person>> CreateAsync(PersonRequest request)
    {
        var errors = await ValidateAsync(request, null);
        if (errors.Count > 0)
            return Result<Person>.Invalid(errors);

        var now = _time.GetUtcNow();
        var person = await ApplyAsync(
            new Person
            {
                Id = Guid.NewGuid(),
                Name = "",
                CreatedAt = now,
            },
            request,
            now
        );

        await _repository.AddAsync(person);
        return Result<Person>.Success(person);
    }

    public async Task<Result<Person>> UpdateAsync(Guid id, PersonRequest request)
    {
        var existing = await _repository.GetByIdAsync(id);
        if (existing is null)
            return Result<Person>.NotFound();

        var errors = await ValidateAsync(request, id);
        if (errors.Count > 0)
            return Result<Person>.Invalid(errors);

        var updated = await ApplyAsync(existing, request, _time.GetUtcNow());
        return await _repository.UpdateAsync(updated)
            ? Result<Person>.Success(updated)
            : Result<Person>.NotFound();
    }

    public async Task<Result<Person>> SetNextActionAsync(Guid id, NextActionUpdate request)
    {
        var existing = await _repository.GetByIdAsync(id);
        if (existing is null)
            return Result<Person>.NotFound();

        var updated = existing with
        {
            NextAction = Text.Clean(request.Action),
            NextActionAt = request.At,
            UpdatedAt = _time.GetUtcNow(),
        };

        return await _repository.UpdateAsync(updated)
            ? Result<Person>.Success(updated)
            : Result<Person>.NotFound();
    }

    public Task<bool> DeleteAsync(Guid id) => _repository.DeleteAsync(id);

    /// <summary>
    /// מעתיק את הבקשה (אחרי בדיקה) לאדם. ביצירה ובעדכון זה אותו דבר.
    /// ארגון נשמר רק לעובד בארגון; לעצמאי ולהיכרות אישית אין ארגון.
    /// </summary>
    private async Task<Person> ApplyAsync(Person person, PersonRequest request, DateTimeOffset now)
    {
        var isEmployee = request.Affiliation == PersonAffiliation.Employee;

        return person with
        {
            Name = request.Name!.Trim(),
            Affiliation = request.Affiliation,
            OrganizationId = isEmployee
                ? await _links.ResolveOrganizationAsync(
                    request.OrganizationId,
                    request.OrganizationName
                )
                : null,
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

    private async Task<Dictionary<string, string[]>> ValidateAsync(PersonRequest request, Guid? id)
    {
        var errors = new Dictionary<string, string[]>();

        Text.ValidateName(errors, "name", request.Name, Person.MaxNameLength);

        if (request.Affiliation == PersonAffiliation.Employee)
            await _links.ValidateOrganizationAsync(
                errors,
                request.OrganizationId,
                request.OrganizationName
            );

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
