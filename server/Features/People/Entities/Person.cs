namespace Server.Features.People.Entities;

/// <summary>
/// אדם שדיברתי איתו בחיפוש העבודה, סביב משרה או בלי קשר למשרה.
/// על האדם נשמר מי הוא (איפה הוא נמצא). מה הוא עשה במשרה נשמר בתפקיד שלו במשרה (JobPerson).
/// באתר הוא נקרא בינתיים "איש קשר".
/// </summary>
public record Person
{
    public const int MaxNameLength = 200;
    public Guid Id { get; init; }
    public required string Name { get; init; }

    /// <summary>איפה האדם נמצא. null = לא ידוע.</summary>
    public PersonAffiliation? Affiliation { get; init; }

    /// <summary>הארגון שבו האדם עובד: חברה או חברת השמה. רק לעובד בארגון, ו־null = ארגון לא ידוע.</summary>
    public Guid? OrganizationId { get; init; }

    /// <summary>התפקיד או הכותרת בארגון, למשל "Software Team Lead".</summary>
    public string? Title { get; init; }
    public string? Phone { get; init; }
    public string? Email { get; init; }

    /// <summary>הקישור לפרופיל. ייחודי: אין שני אנשי קשר עם אותו פרופיל.</summary>
    public string? LinkedIn { get; init; }
    public string? Notes { get; init; }

    /// <summary>מחושב מהפעולות מול האדם. לא ממולא ידנית.</summary>
    public DateOnly? LastContactAt { get; init; }
    public string? NextAction { get; init; }
    public DateOnly? NextActionAt { get; init; }
    public DateTimeOffset CreatedAt { get; init; }
    public DateTimeOffset UpdatedAt { get; init; }
}
