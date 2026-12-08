using Server.Common;
using Server.Features.Interactions.Contracts;
using Server.Features.Interactions.Entities;
using Server.Features.Recruiters.Entities;

namespace Server.Features.Interactions.Services;

public interface IInteractionService
{
    Task<IReadOnlyList<Interaction>> GetAllAsync();
    Task<Result<InteractionResponse>> CreateAsync(InteractionRequest request);
    Task<Result<InteractionResponse>> UpdateAsync(Guid id, InteractionRequest request);
    Task<Result<Recruiter>> DeleteAsync(Guid id);
}
