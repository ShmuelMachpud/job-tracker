using Server.Features.Organizations.Entities;

namespace Server.Features.Organizations.Contracts;

/// <summary>יצירה ועדכון של ארגון.</summary>
public record OrganizationRequest(
    string? Name,
    OrganizationType? Type,
    string? Website,
    string? CareersUrl,
    string? LinkedIn,
    string? Industry,
    string? Phone,
    string? Email,
    string? Notes
);
