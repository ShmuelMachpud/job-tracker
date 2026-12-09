using Microsoft.EntityFrameworkCore;
using Server.Data;
using Server.Features.Goals.Entities;

namespace Server.Features.Goals.Data;

public class EfGoalRepository : IGoalRepository
{
    private readonly AppDbContext _db;

    public EfGoalRepository(AppDbContext db)
    {
        _db = db;
    }

    public async Task<IReadOnlyList<Goal>> GetAllAsync() =>
        await _db.Goals.AsNoTracking().OrderBy(g => g.Position).ToListAsync();

    public async Task ReplaceAllAsync(IReadOnlyList<Goal> goals)
    {
        // מחיקה והוספה בטרנזקציה אחת: או שכל הרשימה מתחלפת, או שלא משתנה כלום
        await using var transaction = await _db.Database.BeginTransactionAsync();
        await _db.Goals.ExecuteDeleteAsync();
        _db.Goals.AddRange(goals);
        await _db.SaveChangesAsync();
        await transaction.CommitAsync();
    }
}
