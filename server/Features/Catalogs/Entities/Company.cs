namespace Server.Features.Catalogs.Entities;

/// <summary>חברה מגייסת: החברה שבה המשרה עצמה.</summary>
public record Company : ICatalogItem
{
    public const int MaxNameLength = 200;
    public Guid Id { get; init; }
    public required string Name { get; init; }
    public string? Website { get; init; }

    /// <summary>הדף עם רשימת המשרות של החברה.</summary>
    public string? CareersUrl { get; init; }
    public string? LinkedIn { get; init; }

    /// <summary>תחום, למשל סייבר, פינטק, AI.</summary>
    public string? Industry { get; init; }
    public string? Notes { get; init; }
    public DateTimeOffset CreatedAt { get; init; }
    public DateTimeOffset UpdatedAt { get; init; }
}
