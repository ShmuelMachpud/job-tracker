namespace Server.Features.OAuth.Entities;

/// <summary>
/// חיבור של סוכן AI שאישרת בדף האישור, למשל אפליקציית Claude.
/// כל עוד החיבור קיים ולא פג, הסוכן מקבל טוקנים חדשים. מחיקת השורה מנתקת אותו מיד.
/// RefreshTokenHash: רק ה־hash של טוקן הרענון נשמר, כך שמי שקורא את המסד לא יכול להשתמש בו.
/// בכל רענון הטוקן מתחלף, והישן מפסיק לעבוד.
/// </summary>
public record AgentGrant
{
    public const int MaxClientNameLength = 200;

    public Guid Id { get; init; }
    public required string ClientName { get; init; }
    public required string RefreshTokenHash { get; init; }
    public DateTimeOffset CreatedAt { get; init; }
    public DateTimeOffset RefreshedAt { get; init; }
    public DateTimeOffset ExpiresAt { get; init; }
}
