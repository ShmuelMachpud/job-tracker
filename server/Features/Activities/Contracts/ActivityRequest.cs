using Server.Features.Activities.Entities;

namespace Server.Features.Activities.Contracts;

/// <summary>
/// יצירה ועדכון של פעולה.
/// Time: אופציונלי. בלי שעה, הפעולה נשמרת בלי שעה.
/// NextAction: אם נשלח, מעדכן באותה שמירה גם את הפעולה הבאה של האדם (ריק = לנקות). בלי אדם, לא נבדק.
/// </summary>
public record ActivityRequest(
    ActivityType? Type,
    DateOnly? Date,
    TimeOnly? Time,
    ActivityChannel? Channel,
    string? Summary,
    Guid? PersonId,
    Guid? ApplicationId,
    Guid? OrganizationId,
    NextActionUpdate? NextAction
);

public record NextActionUpdate(string? Action, DateOnly? At);
