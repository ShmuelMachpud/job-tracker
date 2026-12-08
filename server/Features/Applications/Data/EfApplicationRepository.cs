using Microsoft.EntityFrameworkCore;
using Server.Data;
using Server.Features.Applications.Entities;

namespace Server.Features.Applications.Data;

public class EfApplicationRepository : IApplicationRepository
{
    private readonly AppDbContext _db;

    public EfApplicationRepository(AppDbContext db)
    {
        _db = db;
    }

    public async Task<IReadOnlyList<JobApplication>> GetAllAsync() => await LoadAsync(Query());

    public async Task<JobApplication?> GetByIdAsync(Guid id) =>
        (await LoadAsync(Query().Where(a => a.Id == id))).FirstOrDefault();

    public Task<bool> ExistsAsync(Guid id) => _db.Applications.AnyAsync(a => a.Id == id);

    public async Task AddAsync(JobApplication application)
    {
        _db.Applications.Add(application with { CompanyName = null });
        await _db.SaveChangesAsync();
    }

    /// <summary>
    /// אנשי הקשר נשמרים מחדש: מוחקים את הקיימים ומוסיפים את מה שבמשרה, באותה טרנזקציה.
    /// </summary>
    public async Task<bool> UpdateAsync(JobApplication application)
    {
        await using var transaction = await _db.Database.BeginTransactionAsync();

        if (!await _db.Applications.AnyAsync(a => a.Id == application.Id))
            return false;

        await _db
            .ApplicationContacts.Where(c => c.ApplicationId == application.Id)
            .ExecuteDeleteAsync();

        _db.Applications.Update(application with { CompanyName = null, Contacts = [] });
        _db.ApplicationContacts.AddRange(application.Contacts);

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            // אף שורה לא עודכנה: המשרה נמחקה בינתיים
            return false;
        }

        await transaction.CommitAsync();
        return true;
    }

    public async Task<bool> DeleteAsync(Guid id) =>
        await _db.Applications.Where(a => a.Id == id).ExecuteDeleteAsync() > 0;

    private IQueryable<JobApplication> Query() =>
        _db.Applications.AsNoTracking().Include(a => a.Contacts);

    /// <summary>
    /// המשרות עם שם החברה לתצוגה. שמות החברות נטענים בשאילתה אחת קטנה,
    /// רק לחברות של המשרות שנטענו.
    /// </summary>
    private async Task<List<JobApplication>> LoadAsync(IQueryable<JobApplication> query)
    {
        var applications = await query.ToListAsync();
        var companyIds = applications.Select(a => a.CompanyId).OfType<Guid>().Distinct().ToList();
        var names = await _db
            .Organizations.Where(o => companyIds.Contains(o.Id))
            .ToDictionaryAsync(o => o.Id, o => o.Name);

        return applications
            .Select(a =>
                a with
                {
                    CompanyName = a.CompanyId is { } id ? names.GetValueOrDefault(id) : null,
                }
            )
            .ToList();
    }
}
