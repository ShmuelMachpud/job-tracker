using System.ComponentModel;
using Server.Features.Organizations.Entities;

namespace Server.Features.Mcp.Contracts;

/// <summary>
/// פרטי ארגון שהסוכן שולח ב־add_organization וב־update_organization.
/// ב־update_organization: שדה שלא נשלח (null) נשאר כמו שהוא, ומחרוזת ריקה מוחקת את הערך.
/// </summary>
public record OrganizationFields(
    [property: Description("Organization name. Required when adding.")] string? Name = null,
    [property: Description(
        "employer (a hiring company) or agency (a recruitment agency). Required when adding."
    )]
        OrganizationType? Type = null,
    [property: Description("Website URL.")] string? Website = null,
    [property: Description("Careers page URL. Employers only.")] string? CareersUrl = null,
    [property: Description("LinkedIn page URL.")] string? LinkedIn = null,
    [property: Description("Industry, e.g. 'Fintech'. Employers only.")] string? Industry = null,
    string? Phone = null,
    string? Email = null,
    string? Notes = null
);
