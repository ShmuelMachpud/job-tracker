using Server.Features.Goals.Entities;

namespace Server.Features.Goals.Data;

public interface IGoalRepository
{
    /// <summary>כל היעדים, לפי הסדר בכרטיס.</summary>
    Task<IReadOnlyList<Goal>> GetAllAsync();

    /// <summary>מחליף את כל היעדים ברשימה החדשה, בשמירה אחת.</summary>
    Task ReplaceAllAsync(IReadOnlyList<Goal> goals);
}
