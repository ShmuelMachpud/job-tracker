using Server.Common;
using Server.Features.Catalogs.Data;
using Server.Features.Catalogs.Entities;

namespace Server.Features.Catalogs.Services;

/// <summary>
/// קישור של משרה או איש קשר לחברה ולחברת השמה.
/// האתר שולח מזהה של פריט קיים, או שם: שם שכבר קיים ברשימה מקשר אליו, ושם חדש נוסף לרשימה.
/// כך "בחירה מהרשימה עם הוספה מהירה" לא דורשת מהאתר שתי בקשות.
/// הבדיקה (Validate) נפרדת מהיצירה (Resolve), כדי שבקשה לא תקינה לא תשאיר אחריה פריט חדש.
/// </summary>
public class CatalogLinks
{
    private readonly ICatalogRepository<Company> _companies;
    private readonly ICatalogRepository<Agency> _agencies;
    private readonly TimeProvider _time;

    public CatalogLinks(
        ICatalogRepository<Company> companies,
        ICatalogRepository<Agency> agencies,
        TimeProvider time
    )
    {
        _companies = companies;
        _agencies = agencies;
        _time = time;
    }

    public Task ValidateCompanyAsync(Dictionary<string, string[]> errors, Guid? id, string? name) =>
        ValidateAsync(_companies, errors, "companyId", "החברה", Company.MaxNameLength, id, name);

    public Task ValidateAgencyAsync(Dictionary<string, string[]> errors, Guid? id, string? name) =>
        ValidateAsync(_agencies, errors, "agencyId", "חברת ההשמה", Agency.MaxNameLength, id, name);

    public Task<Guid?> ResolveCompanyAsync(Guid? id, string? name) =>
        ResolveAsync(_companies, id, name, (newId, newName, now) => new Company
            {
                Id = newId,
                Name = newName,
                CreatedAt = now,
                UpdatedAt = now,
            });

    public Task<Guid?> ResolveAgencyAsync(Guid? id, string? name) =>
        ResolveAsync(_agencies, id, name, (newId, newName, now) => new Agency
            {
                Id = newId,
                Name = newName,
                CreatedAt = now,
                UpdatedAt = now,
            });

    /// <summary>האם נבחר משהו: מזהה, או שם לא ריק.</summary>
    public static bool HasValue(Guid? id, string? name) =>
        id is not null || Text.Clean(name) is not null;

    private static async Task ValidateAsync<T>(
        ICatalogRepository<T> repository,
        Dictionary<string, string[]> errors,
        string field,
        string label,
        int maxLength,
        Guid? id,
        string? name
    )
        where T : class, ICatalogItem
    {
        if (id is { } existingId)
        {
            if (!await repository.ExistsAsync(existingId))
                errors[field] = [$"{label} לא נמצאה. ייתכן שנמחקה"];
            return;
        }

        if (Text.Clean(name) is { } cleaned && cleaned.Length > maxLength)
            errors[field] = [$"השם של {label} ארוך מדי, עד {maxLength} תווים"];
    }

    private async Task<Guid?> ResolveAsync<T>(
        ICatalogRepository<T> repository,
        Guid? id,
        string? name,
        Func<Guid, string, DateTimeOffset, T> create
    )
        where T : class, ICatalogItem
    {
        if (id is not null)
            return id;

        if (Text.Clean(name) is not { } cleaned)
            return null;

        if (await repository.FindByNameAsync(cleaned) is { } existing)
            return existing.Id;

        var item = create(Guid.NewGuid(), cleaned, _time.GetUtcNow());
        await repository.AddAsync(item);
        return item.Id;
    }
}
