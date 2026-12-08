using Server.Features.Catalogs.Entities;

namespace Server.Features.Catalogs.Data;

/// <summary>שמירה של רשימה מנוהלת (חברות, חברות השמה, פלטפורמות). אותו קוד לכולן.</summary>
public interface ICatalogRepository<T>
    where T : class, ICatalogItem
{
    Task<IReadOnlyList<T>> GetAllAsync();
    Task<T?> GetByIdAsync(Guid id);
    Task<bool> ExistsAsync(Guid id);

    /// <summary>פריט עם אותו שם, בלי הבדל בין אותיות גדולות וקטנות ובלי רווחים בקצוות.</summary>
    Task<T?> FindByNameAsync(string name);
    Task AddAsync(T item);
    Task<bool> UpdateAsync(T item);
    Task<bool> DeleteAsync(Guid id);
}
