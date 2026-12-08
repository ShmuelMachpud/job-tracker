using Server.Features.Catalogs.Entities;

namespace Server.Features.Catalogs.Contracts;

/// <summary>יצירה ועדכון של פלטפורמה. IsActive ריק = פעילה.</summary>
public record PlatformRequest(
    string? Name,
    PlatformTemplate? Template,
    string? Website,
    string? Notes,
    bool? IsActive
);
