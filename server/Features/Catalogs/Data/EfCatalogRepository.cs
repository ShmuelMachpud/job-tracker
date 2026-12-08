using Microsoft.EntityFrameworkCore;
using Server.Data;
using Server.Features.Catalogs.Entities;

namespace Server.Features.Catalogs.Data;

public class EfCatalogRepository<T> : ICatalogRepository<T>
    where T : class, ICatalogItem
{
    private readonly AppDbContext _db;

    public EfCatalogRepository(AppDbContext db)
    {
        _db = db;
    }

    private DbSet<T> Items => _db.Set<T>();

    public async Task<IReadOnlyList<T>> GetAllAsync() => await Items.AsNoTracking().ToListAsync();

    public Task<T?> GetByIdAsync(Guid id) =>
        Items.AsNoTracking().FirstOrDefaultAsync(item => item.Id == id);

    public Task<bool> ExistsAsync(Guid id) => Items.AnyAsync(item => item.Id == id);

    public Task<T?> FindByNameAsync(string name)
    {
        var normalized = name.Trim().ToLower();
        return Items.AsNoTracking().FirstOrDefaultAsync(item => item.Name.ToLower() == normalized);
    }

    public async Task AddAsync(T item)
    {
        Items.Add(item);
        await _db.SaveChangesAsync();
    }

    public async Task<bool> UpdateAsync(T item)
    {
        Items.Update(item);
        try
        {
            await _db.SaveChangesAsync();
            return true;
        }
        catch (DbUpdateConcurrencyException)
        {
            // אף שורה לא עודכנה: הפריט נמחק בינתיים
            return false;
        }
    }

    /// <summary>משרות ואנשי קשר שמקושרים לפריט לא נמחקים: המסד מנתק אותם (ON DELETE SET NULL).</summary>
    public async Task<bool> DeleteAsync(Guid id) =>
        await Items.Where(item => item.Id == id).ExecuteDeleteAsync() > 0;
}
