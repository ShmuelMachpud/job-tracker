using Server.Features.Catalogs.Entities;

namespace Server.Features.Organizations.Entities;

/// <summary>
/// ארגון: חברה מעסיקה או חברת השמה. רשימה אחת לשני הסוגים, כדי שארגון שמשנה סוג
/// לא יצטרך מחיקה ויצירה מחדש. שדות שרלוונטיים לסוג אחד בלבד (למשל עמוד קריירה) אופציונליים.
/// </summary>
public record Organization : ICatalogItem
{
    public const int MaxNameLength = 200;
    public Guid Id { get; init; }
    public required string Name { get; init; }
    public OrganizationType Type { get; init; }
    public string? Website { get; init; }

    /// <summary>הדף עם רשימת המשרות של הארגון.</summary>
    public string? CareersUrl { get; init; }
    public string? LinkedIn { get; init; }

    /// <summary>תחום, למשל סייבר, פינטק, AI.</summary>
    public string? Industry { get; init; }

    /// <summary>טלפון כללי של הארגון. הטלפון של אדם נשמר אצל האדם.</summary>
    public string? Phone { get; init; }

    /// <summary>מייל כללי של הארגון. המייל של אדם נשמר אצל האדם.</summary>
    public string? Email { get; init; }
    public string? Notes { get; init; }
    public DateTimeOffset CreatedAt { get; init; }
    public DateTimeOffset UpdatedAt { get; init; }
}
