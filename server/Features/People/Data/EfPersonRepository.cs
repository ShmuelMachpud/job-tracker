using Microsoft.EntityFrameworkCore;
using Server.Data;
using Server.Features.People.Entities;

namespace Server.Features.People.Data;

public class EfPersonRepository : IPersonRepository
{
    private readonly AppDbContext _db;

    public EfPersonRepository(AppDbContext db)
    {
        _db = db;
    }

    public async Task<IReadOnlyList<Person>> GetAllAsync() =>
        await _db.People.AsNoTracking().ToListAsync();

    public Task<Person?> GetByIdAsync(Guid id) =>
        _db.People.AsNoTracking().FirstOrDefaultAsync(r => r.Id == id);

    public Task<bool> ExistsAsync(Guid id) => _db.People.AnyAsync(r => r.Id == id);

    public async Task AddAsync(Person person)
    {
        _db.People.Add(person);
        await _db.SaveChangesAsync();
    }

    public async Task<bool> UpdateAsync(Person person)
    {
        _db.People.Update(person);
        try
        {
            await _db.SaveChangesAsync();
            return true;
        }
        catch (DbUpdateConcurrencyException)
        {
            // אף שורה לא עודכנה: המגייס נמחק בינתיים
            return false;
        }
    }

    /// <summary>המשרות של המגייס לא נמחקות: המסד מנתק אותן (ON DELETE SET NULL).</summary>
    public async Task<bool> DeleteAsync(Guid id) =>
        await _db.People.Where(r => r.Id == id).ExecuteDeleteAsync() > 0;
}
