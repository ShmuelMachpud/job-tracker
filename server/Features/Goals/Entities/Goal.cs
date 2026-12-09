using Server.Features.Activities.Entities;

namespace Server.Features.Goals.Entities;

/// <summary>
/// יעד: כמה פעולות מסוג מסוים לעשות ביום או בשבוע (למשל 5 "שלחתי קו״ח" בשבוע).
/// ההתקדמות לא נשמרת: היא נספרת מיומן הפעולות.
/// </summary>
public record Goal
{
    public const int MaxTarget = 100;
    public Guid Id { get; init; }
    public ActivityType ActivityType { get; init; }

    /// <summary>כמה פעולות בתקופה.</summary>
    public int Target { get; init; }

    public GoalPeriod Period { get; init; }

    /// <summary>הסדר בכרטיס היעדים, מ־0.</summary>
    public int Position { get; init; }

    public DateTimeOffset CreatedAt { get; init; }
}
