using Microsoft.EntityFrameworkCore;
using Server.Data;
using Server.Features.OAuth.Entities;

namespace Server.Features.OAuth.Data;

public class EfAgentGrantRepository : IAgentGrantRepository
{
    private readonly AppDbContext _db;

    public EfAgentGrantRepository(AppDbContext db)
    {
        _db = db;
    }

    public Task<AgentGrant?> GetByIdAsync(Guid id) =>
        _db.AgentGrants.AsNoTracking().FirstOrDefaultAsync(g => g.Id == id);

    public async Task AddAsync(AgentGrant grant)
    {
        _db.AgentGrants.Add(grant);
        await _db.SaveChangesAsync();
    }

    public async Task UpdateAsync(AgentGrant grant)
    {
        _db.AgentGrants.Update(grant);
        await _db.SaveChangesAsync();
    }
}
