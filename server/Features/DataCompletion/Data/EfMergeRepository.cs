using Microsoft.EntityFrameworkCore;
using Server.Data;
using Server.Features.Organizations.Entities;
using Server.Features.People.Entities;

namespace Server.Features.DataCompletion.Data;

/// <summary>
/// הקישורים עוברים בפקודות SQL ישירות, ולפני המחיקה: המחיקה הייתה מנתקת אותם (ON DELETE SET NULL / CASCADE).
/// </summary>
public class EfMergeRepository : IMergeRepository
{
    private readonly AppDbContext _db;

    public EfMergeRepository(AppDbContext db)
    {
        _db = db;
    }

    public async Task<bool> MergePeopleAsync(Person kept, Guid removedId)
    {
        await using var transaction = await _db.Database.BeginTransactionAsync();

        // משרה ששניהם בה: נשארת שורה אחת, של האדם שנשאר.
        // אם האדם שנמחק פרסם אותה, האדם שנשאר מקבל את התפקיד "מפרסם", כדי שהמפרסם של המשרה לא יאבד
        await _db.Database.ExecuteSqlInterpolatedAsync(
            $"""
            UPDATE "JobPeople" AS k
            SET "Role" = 'Publisher'
            FROM "JobPeople" AS r
            WHERE r."PersonId" = {removedId}
              AND r."Role" = 'Publisher'
              AND k."PersonId" = {kept.Id}
              AND k."ApplicationId" = r."ApplicationId"
            """
        );
        await _db.Database.ExecuteSqlInterpolatedAsync(
            $"""
            DELETE FROM "JobPeople" AS r
            WHERE r."PersonId" = {removedId}
              AND EXISTS (
                  SELECT 1 FROM "JobPeople" AS k
                  WHERE k."PersonId" = {kept.Id} AND k."ApplicationId" = r."ApplicationId"
              )
            """
        );
        await _db.Database.ExecuteSqlInterpolatedAsync(
            $"""UPDATE "JobPeople" SET "PersonId" = {kept.Id} WHERE "PersonId" = {removedId}"""
        );

        await _db
            .Activities.Where(a => a.PersonId == removedId)
            .ExecuteUpdateAsync(s => s.SetProperty(a => a.PersonId, kept.Id));

        if (await _db.People.Where(p => p.Id == removedId).ExecuteDeleteAsync() == 0)
            return false;

        _db.People.Update(kept);
        if (!await TrySaveAsync())
            return false;

        await transaction.CommitAsync();
        return true;
    }

    public async Task<bool> MergeOrganizationsAsync(Organization kept, Guid removedId)
    {
        await using var transaction = await _db.Database.BeginTransactionAsync();

        await _db
            .Applications.Where(a => a.EmployerId == removedId)
            .ExecuteUpdateAsync(s => s.SetProperty(a => a.EmployerId, kept.Id));
        await _db
            .Applications.Where(a => a.AgencyId == removedId)
            .ExecuteUpdateAsync(s => s.SetProperty(a => a.AgencyId, kept.Id));
        await _db
            .People.Where(p => p.OrganizationId == removedId)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.OrganizationId, kept.Id));
        await _db
            .Activities.Where(a => a.OrganizationId == removedId)
            .ExecuteUpdateAsync(s => s.SetProperty(a => a.OrganizationId, kept.Id));

        if (await _db.Organizations.Where(o => o.Id == removedId).ExecuteDeleteAsync() == 0)
            return false;

        _db.Organizations.Update(kept);
        if (!await TrySaveAsync())
            return false;

        await transaction.CommitAsync();
        return true;
    }

    private async Task<bool> TrySaveAsync()
    {
        try
        {
            await _db.SaveChangesAsync();
            return true;
        }
        catch (DbUpdateConcurrencyException)
        {
            // אף שורה לא עודכנה: מה שנשאר נמחק בינתיים
            return false;
        }
    }
}
