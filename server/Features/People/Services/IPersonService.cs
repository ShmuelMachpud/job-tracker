using Server.Common;
using Server.Features.Activities.Contracts;
using Server.Features.People.Contracts;
using Server.Features.People.Entities;

namespace Server.Features.People.Services;

public interface IPersonService
{
    Task<IReadOnlyList<Person>> GetAllAsync();
    Task<Person?> GetByIdAsync(Guid id);
    Task<Result<Person>> CreateAsync(PersonRequest request);
    Task<Result<Person>> UpdateAsync(Guid id, PersonRequest request);

    /// <summary>מחליף רק את הפעולה הבאה ואת התאריך שלה. שאר הפרטים לא משתנים.</summary>
    Task<Result<Person>> SetNextActionAsync(Guid id, NextActionUpdate request);

    Task<bool> DeleteAsync(Guid id);
}
