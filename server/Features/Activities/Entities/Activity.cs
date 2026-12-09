namespace Server.Features.Activities.Entities;

/// <summary>
/// פעולה ביומן: כל דבר שעשיתי או שעשו מולי, עם תאריך.
/// יכולה להיות קשורה לאדם, למשרה, לארגון, לכמה מהם, או לאף אחד מהם.
/// </summary>
public record Activity
{
    public const int MaxSummaryLength = 2000;
    public Guid Id { get; init; }
    public ActivityType Type { get; init; }
    public DateOnly Date { get; init; }

    /// <summary>השעה לפי שעון ישראל, לסדר בתוך היום. null = לא ידועה (פעולות מלפני שהשדה נוסף).</summary>
    public TimeOnly? Time { get; init; }

    /// <summary>null = לא צוין.</summary>
    public ActivityChannel? Channel { get; init; }

    /// <summary>מה היה. חובה רק בפעולה מסוג "אחר".</summary>
    public string? Summary { get; init; }

    public Guid? PersonId { get; init; }
    public Guid? ApplicationId { get; init; }
    public Guid? OrganizationId { get; init; }
    public DateTimeOffset CreatedAt { get; init; }
    public DateTimeOffset UpdatedAt { get; init; }
}
