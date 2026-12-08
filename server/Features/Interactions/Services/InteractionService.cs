using Server.Common;
using Server.Features.Applications.Data;
using Server.Features.Interactions.Contracts;
using Server.Features.Interactions.Data;
using Server.Features.Interactions.Entities;
using Server.Features.People.Data;
using Server.Features.People.Entities;

namespace Server.Features.Interactions.Services;

public class InteractionService : IInteractionService
{
    private readonly IInteractionRepository _repository;
    private readonly IPersonRepository _people;
    private readonly IApplicationRepository _applications;
    private readonly TimeProvider _time;

    public InteractionService(
        IInteractionRepository repository,
        IPersonRepository people,
        IApplicationRepository applications,
        TimeProvider time
    )
    {
        _repository = repository;
        _people = people;
        _applications = applications;
        _time = time;
    }

    public Task<IReadOnlyList<Interaction>> GetAllAsync() => _repository.GetAllAsync();

    public async Task<Result<InteractionResponse>> CreateAsync(InteractionRequest request)
    {
        var errors = await ValidateAsync(request);
        if (request.PersonId is null)
            errors["personId"] = ["חובה לבחור מגייס"];
        if (errors.Count > 0)
            return Result<InteractionResponse>.Invalid(errors);

        var person = await _people.GetByIdAsync(request.PersonId!.Value);
        if (person is null)
            return Invalid("personId", "המגייס לא נמצא. ייתכן שנמחק");

        var now = _time.GetUtcNow();
        var interaction = Apply(
            new Interaction
            {
                Id = Guid.NewGuid(),
                PersonId = person.Id,
                Summary = "",
                CreatedAt = now,
            },
            request,
            now
        );
        var updatedPerson = UpdatePerson(
            person,
            Later(await _repository.LatestDateAsync(person.Id, null), interaction.Date),
            request.NextAction,
            now
        );

        await _repository.AddAsync(interaction, updatedPerson);
        return Result<InteractionResponse>.Success(new(interaction, updatedPerson));
    }

    /// <summary>המגייס של רשומה קיימת לא משתנה. PersonId בבקשה לא נבדק בעדכון.</summary>
    public async Task<Result<InteractionResponse>> UpdateAsync(Guid id, InteractionRequest request)
    {
        var errors = await ValidateAsync(request);
        if (errors.Count > 0)
            return Result<InteractionResponse>.Invalid(errors);

        var existing = await _repository.GetByIdAsync(id);
        if (existing is null)
            return Result<InteractionResponse>.NotFound();

        var person = await _people.GetByIdAsync(existing.PersonId);
        if (person is null)
            return Result<InteractionResponse>.NotFound();

        var now = _time.GetUtcNow();
        var updated = Apply(existing, request, now);
        var latest = Later(await _repository.LatestDateAsync(person.Id, id), updated.Date);
        var updatedPerson = UpdatePerson(person, latest, request.NextAction, now);

        return await _repository.UpdateAsync(updated, updatedPerson)
            ? Result<InteractionResponse>.Success(new(updated, updatedPerson))
            : Result<InteractionResponse>.NotFound();
    }

    /// <summary>מוחק את הרשומה, ומחשב מחדש את "קשר אחרון" מהרשומות שנשארו.</summary>
    public async Task<Result<Person>> DeleteAsync(Guid id)
    {
        var existing = await _repository.GetByIdAsync(id);
        if (existing is null)
            return Result<Person>.NotFound();

        var person = await _people.GetByIdAsync(existing.PersonId);
        if (person is null)
            return Result<Person>.NotFound();

        var updated = person with
        {
            LastContactAt = await _repository.LatestDateAsync(person.Id, id),
            UpdatedAt = _time.GetUtcNow(),
        };

        return await _repository.DeleteAsync(id, updated)
            ? Result<Person>.Success(updated)
            : Result<Person>.NotFound();
    }

    private static DateOnly Later(DateOnly? a, DateOnly b) => a is { } date && date > b ? date : b;

    private Interaction Apply(
        Interaction interaction,
        InteractionRequest request,
        DateTimeOffset now
    ) =>
        interaction with
        {
            ApplicationId = request.ApplicationId,
            Date = request.Date ?? DateOnly.FromDateTime(_time.GetLocalNow().DateTime),
            Channel = request.Channel!.Value,
            Direction = request.Direction!.Value,
            Summary = request.Summary!.Trim(),
            UpdatedAt = now,
        };

    /// <summary>
    /// "קשר אחרון" הוא התאריך המאוחר ביומן.
    /// הפעולה הבאה מתעדכנת רק כשהבקשה כוללת אותה.
    /// </summary>
    private static Person UpdatePerson(
        Person person,
        DateOnly lastContact,
        NextActionUpdate? nextAction,
        DateTimeOffset now
    )
    {
        return person with
        {
            LastContactAt = lastContact,
            NextAction = nextAction is null ? person.NextAction : Clean(nextAction.Action),
            NextActionAt = nextAction is null ? person.NextActionAt : nextAction.At,
            UpdatedAt = now,
        };
    }

    private async Task<Dictionary<string, string[]>> ValidateAsync(InteractionRequest request)
    {
        var errors = new Dictionary<string, string[]>();

        if (string.IsNullOrWhiteSpace(request.Summary))
            errors["summary"] = ["חובה לכתוב תקציר"];
        else if (request.Summary.Trim().Length > Interaction.MaxSummaryLength)
            errors["summary"] = [$"התקציר ארוך מדי, עד {Interaction.MaxSummaryLength} תווים"];

        if (request.Channel is null)
            errors["channel"] = ["חובה לבחור ערוץ"];

        if (request.Direction is null)
            errors["direction"] = ["חובה לבחור מי פנה"];

        if (
            request.ApplicationId is { } applicationId
            && !await _applications.ExistsAsync(applicationId)
        )
            errors["applicationId"] = ["המשרה לא נמצאה. ייתכן שנמחקה"];

        return errors;
    }

    private static Result<InteractionResponse> Invalid(string field, string message) =>
        Result<InteractionResponse>.Invalid(
            new Dictionary<string, string[]> { [field] = [message] }
        );

    private static string? Clean(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
