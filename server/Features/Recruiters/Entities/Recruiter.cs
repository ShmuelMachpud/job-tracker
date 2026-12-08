namespace Server.Features.Recruiters.Entities;

/// <summary>
/// איש קשר בחיפוש העבודה: מגייסת בחברה, מגייסת בחברת השמה, מנהל מגייס או עובד.
/// בקוד ובמסד השם נשאר Recruiter; באתר הוא נקרא "איש קשר".
/// </summary>
public record Recruiter
{
    public const int MaxNameLength = 200;
    public Guid Id { get; init; }
    public required string Name { get; init; }
    public RecruiterKind Kind { get; init; }

    /// <summary>חברת ההשמה, למגייסת בחברת השמה.</summary>
    public Guid? AgencyId { get; init; }

    /// <summary>החברה שבה איש הקשר עובד, למגייסת פנימית, מנהל מגייס ועובד.</summary>
    public Guid? CompanyId { get; init; }

    /// <summary>התפקיד או הכותרת, למשל "Software Team Lead".</summary>
    public string? Title { get; init; }
    public string? Phone { get; init; }
    public string? Email { get; init; }

    /// <summary>הקישור לפרופיל. ייחודי: אין שני אנשי קשר עם אותו פרופיל.</summary>
    public string? LinkedIn { get; init; }
    public string? Notes { get; init; }

    /// <summary>מחושב מיומן הקשר. לא ממולא ידנית.</summary>
    public DateOnly? LastContactAt { get; init; }
    public string? NextAction { get; init; }
    public DateOnly? NextActionAt { get; init; }
    public DateTimeOffset CreatedAt { get; init; }
    public DateTimeOffset UpdatedAt { get; init; }
}
