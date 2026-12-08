namespace Server.Features.Catalogs.Entities;

/// <summary>איפה מצאתי את המשרה: לינקדאין, AllJobs, קבוצת וואטסאפ וכו'.</summary>
public record Platform : ICatalogItem
{
    public const int MaxNameLength = 100;
    public Guid Id { get; init; }
    public required string Name { get; init; }

    /// <summary>קובעת אילו סוגי משרות יש בפלטפורמה, ואיזה טופס מוצג לכל סוג.</summary>
    public PlatformTemplate Template { get; init; }
    public string? Website { get; init; }
    public string? Notes { get; init; }

    /// <summary>פלטפורמה לא פעילה לא מוצגת בבחירה, אבל המשרות שלה נשמרות.</summary>
    public bool IsActive { get; init; } = true;
    public DateTimeOffset CreatedAt { get; init; }
    public DateTimeOffset UpdatedAt { get; init; }
}
