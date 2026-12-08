using Server.Common;
using Server.Features.Catalogs.Data;
using Server.Features.Catalogs.Entities;

namespace Server.Features.Catalogs.Services;

/// <summary>
/// הלוגיקה המשותפת לרשימות המנוהלות: שם חובה וייחודי, יצירה, עדכון ומחיקה.
/// כל רשימה מגדירה רק את הבדיקות ואת העתקת השדות שלה.
/// </summary>
public abstract class CatalogService<T, TRequest>
    where T : class, ICatalogItem
{
    private readonly ICatalogRepository<T> _repository;
    private readonly TimeProvider _time;

    protected CatalogService(ICatalogRepository<T> repository, TimeProvider time)
    {
        _repository = repository;
        _time = time;
    }

    /// <summary>למשל "חברה", להודעות שגיאה.</summary>
    protected abstract string ItemLabel { get; }
    protected abstract int MaxNameLength { get; }
    protected abstract string? NameOf(TRequest request);
    protected abstract T Create(Guid id, DateTimeOffset now);
    protected abstract T Apply(T item, TRequest request, DateTimeOffset now);

    protected virtual void Validate(TRequest request, Dictionary<string, string[]> errors) { }

    public Task<IReadOnlyList<T>> GetAllAsync() => _repository.GetAllAsync();

    public Task<T?> GetByIdAsync(Guid id) => _repository.GetByIdAsync(id);

    public async Task<Result<T>> CreateAsync(TRequest request)
    {
        var errors = await ValidateAsync(request, null);
        if (errors.Count > 0)
            return Result<T>.Invalid(errors);

        var now = _time.GetUtcNow();
        var item = Apply(Create(Guid.NewGuid(), now), request, now);
        await _repository.AddAsync(item);
        return Result<T>.Success(item);
    }

    public async Task<Result<T>> UpdateAsync(Guid id, TRequest request)
    {
        var errors = await ValidateAsync(request, id);
        if (errors.Count > 0)
            return Result<T>.Invalid(errors);

        var existing = await _repository.GetByIdAsync(id);
        if (existing is null)
            return Result<T>.NotFound();

        var updated = Apply(existing, request, _time.GetUtcNow());
        return await _repository.UpdateAsync(updated)
            ? Result<T>.Success(updated)
            : Result<T>.NotFound();
    }

    public Task<bool> DeleteAsync(Guid id) => _repository.DeleteAsync(id);

    private async Task<Dictionary<string, string[]>> ValidateAsync(TRequest request, Guid? id)
    {
        var errors = new Dictionary<string, string[]>();
        var name = NameOf(request);
        Text.ValidateName(errors, "name", name, MaxNameLength);

        if (!errors.ContainsKey("name"))
        {
            var sameName = await _repository.FindByNameAsync(name!);
            if (sameName is not null && sameName.Id != id)
                errors["name"] = [$"כבר יש {ItemLabel} בשם הזה"];
        }

        Validate(request, errors);
        return errors;
    }
}
