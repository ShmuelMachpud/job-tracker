using Server.Features.Interactions.Entities;
using Server.Features.People.Entities;

namespace Server.Features.Interactions.Data;

public interface IInteractionRepository
{
    Task<IReadOnlyList<Interaction>> GetAllAsync();
    Task<Interaction?> GetByIdAsync(Guid id);

    /// <summary>שומר את הרשומה ואת המגייס המעודכן יחד, כך ששניהם נשמרים או שאף אחד לא.</summary>
    Task AddAsync(Interaction interaction, Person person);

    Task<bool> UpdateAsync(Interaction interaction, Person person);

    /// <summary>מוחק את הרשומה ושומר את המגייס המעודכן, באותה שמירה.</summary>
    Task<bool> DeleteAsync(Guid id, Person person);

    /// <summary>התאריך המאוחר ביומן של המגייס, בלי רשומה מסוימת (זו שמתעדכנת או נמחקת).</summary>
    Task<DateOnly?> LatestDateAsync(Guid personId, Guid? excludingId);
}
