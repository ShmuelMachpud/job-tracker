using Microsoft.EntityFrameworkCore;
using Server.Data;
using Server.Features.Activities.Entities;
using Server.Features.Applications.Entities;
using Server.Features.People.Entities;

namespace Server.Features.Activities.Data;

public class EfActivityRepository : IActivityRepository
{
    private readonly AppDbContext _db;

    public EfActivityRepository(AppDbContext db)
    {
        _db = db;
    }

    public async Task<IReadOnlyList<Activity>> GetAllAsync() =>
        await _db.Activities.AsNoTracking().ToListAsync();

    public Task<Activity?> GetByIdAsync(Guid id) =>
        _db.Activities.AsNoTracking().FirstOrDefaultAsync(a => a.Id == id);

    public async Task AddAsync(
        Activity activity,
        IReadOnlyList<Person> people,
        JobApplication? application
    )
    {
        _db.Activities.Add(activity);
        Track(people, application);
        await _db.SaveChangesAsync();
    }

    public async Task<bool> UpdateAsync(
        Activity activity,
        IReadOnlyList<Person> people,
        JobApplication? application
    )
    {
        _db.Activities.Update(activity);
        Track(people, application);
        try
        {
            await _db.SaveChangesAsync();
            return true;
        }
        catch (DbUpdateConcurrencyException)
        {
            // הפעולה, האדם או המשרה נמחקו בינתיים
            return false;
        }
    }

    public async Task<bool> DeleteAsync(Guid id, IReadOnlyList<Person> people)
    {
        await using var transaction = await _db.Database.BeginTransactionAsync();
        var deleted = await _db.Activities.Where(a => a.Id == id).ExecuteDeleteAsync() > 0;
        if (!deleted)
            return false;

        _db.People.UpdateRange(people);
        await _db.SaveChangesAsync();
        await transaction.CommitAsync();
        return true;
    }

    public Task<DateOnly?> LatestDateAsync(Guid personId, Guid? excludingId) =>
        _db
            .Activities.Where(a => a.PersonId == personId && a.Id != excludingId)
            .MaxAsync(a => (DateOnly?)a.Date);

    /// <summary>
    /// במשרה משתנה רק הסטטוס, ולכן האנשים שלה לא נשמרים מחדש (People ריק = בלי שינוי בטבלת JobPeople).
    /// </summary>
    private void Track(IReadOnlyList<Person> people, JobApplication? application)
    {
        _db.People.UpdateRange(people);
        if (application is not null)
            _db.Applications.Update(application with { EmployerName = null, People = [] });
    }
}
