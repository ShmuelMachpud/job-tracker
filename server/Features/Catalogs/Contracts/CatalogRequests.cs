using Server.Features.Catalogs.Entities;

namespace Server.Features.Catalogs.Contracts;

/// <summary>יצירה ועדכון של חברה.</summary>
public record CompanyRequest(
    string? Name,
    string? Website,
    string? CareersUrl,
    string? LinkedIn,
    string? Industry,
    string? Notes
);

/// <summary>יצירה ועדכון של חברת השמה.</summary>
public record AgencyRequest(
    string? Name,
    string? Website,
    string? LinkedIn,
    string? Phone,
    string? Email,
    string? Notes
);

/// <summary>יצירה ועדכון של פלטפורמה. IsActive ריק = פעילה.</summary>
public record PlatformRequest(
    string? Name,
    PlatformTemplate? Template,
    string? Website,
    string? Notes,
    bool? IsActive
);
