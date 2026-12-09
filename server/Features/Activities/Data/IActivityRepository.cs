using Server.Features.Activities.Entities;
using Server.Features.Applications.Entities;
using Server.Features.People.Entities;

namespace Server.Features.Activities.Data;

public interface IActivityRepository
{
    Task<IReadOnlyList<Activity>> GetAllAsync();
    Task<Activity?> GetByIdAsync(Guid id);

    /// <summary>
    /// שומר את הפעולה, את האנשים המעודכנים ואת המשרה (אם הסטטוס שלה השתנה) יחד,
    /// כך שכולם נשמרים או שאף אחד לא.
    /// </summary>
    Task AddAsync(Activity activity, IReadOnlyList<Person> people, JobApplication? application);

    Task<bool> UpdateAsync(
        Activity activity,
        IReadOnlyList<Person> people,
        JobApplication? application
    );

    /// <summary>מוחק את הפעולה ושומר את האנשים המעודכנים, באותה שמירה.</summary>
    Task<bool> DeleteAsync(Guid id, IReadOnlyList<Person> people);

    /// <summary>התאריך המאוחר בפעולות של האדם, בלי פעולה מסוימת (זו שמתעדכנת או נמחקת).</summary>
    Task<DateOnly?> LatestDateAsync(Guid personId, Guid? excludingId);
}
