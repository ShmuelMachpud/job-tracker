using Server.Features.OAuth.Entities;

namespace Server.Features.OAuth.Data;

public interface IAgentGrantRepository
{
    Task<AgentGrant?> GetByIdAsync(Guid id);
    Task AddAsync(AgentGrant grant);
    Task UpdateAsync(AgentGrant grant);
}
