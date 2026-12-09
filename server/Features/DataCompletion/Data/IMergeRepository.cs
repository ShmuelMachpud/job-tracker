using Server.Features.Organizations.Entities;
using Server.Features.People.Entities;

namespace Server.Features.DataCompletion.Data;

/// <summary>
/// שמירה של מיזוג כפילויות. כל מיזוג רץ בטרנזקציה אחת: או שהכול עובר, או ששום דבר לא משתנה.
/// </summary>
public interface IMergeRepository
{
    /// <summary>
    /// מעביר את המשרות והפעולות של האדם שנמחק לאדם שנשאר, מוחק אותו, ושומר את האדם שנשאר.
    /// false אם אחד מהם נמחק בינתיים.
    /// </summary>
    Task<bool> MergePeopleAsync(Person kept, Guid removedId);

    /// <summary>
    /// מעביר את המשרות, האנשים והפעולות של הארגון שנמחק לארגון שנשאר, מוחק אותו, ושומר את הארגון שנשאר.
    /// false אם אחד מהם נמחק בינתיים.
    /// </summary>
    Task<bool> MergeOrganizationsAsync(Organization kept, Guid removedId);
}
