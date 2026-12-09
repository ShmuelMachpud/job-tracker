using System.ComponentModel;
using ModelContextProtocol.Server;
using Server.Features.Mcp.Contracts;
using Server.Features.Mcp.Helpers;
using Server.Features.Organizations.Contracts;
using Server.Features.Organizations.Entities;
using Server.Features.Organizations.Services;

namespace Server.Features.Mcp.Tools;

/// <summary>כלים לארגונים: חברות מעסיקות וחברות השמה. עוברים דרך OrganizationService, כמו האתר.</summary>
[McpServerToolType]
public class OrganizationTools(OrganizationService organizations)
{
    private const string OrganizationNotFound = "הארגון לא נמצא. חפש אותו עם search.";

    [McpServerTool(Name = "add_organization", Destructive = false)]
    [Description(
        "Add a new organization: a hiring company (employer) or a recruitment agency. "
            + "Search first. add_job and add_person also create an organization by name when needed."
    )]
    public async Task<Organization> AddOrganization(
        [Description("The organization's details. Name and type are required.")]
            OrganizationFields organization
    ) =>
        (await organizations.CreateAsync(ToRequest(organization, existing: null))).Unwrap(
            OrganizationNotFound
        );

    [McpServerTool(Name = "update_organization", Idempotent = true)]
    [Description(
        "Update some details of an organization, including its type. "
            + "Only the fields you send change; send an empty string to clear a text field."
    )]
    public async Task<Organization> UpdateOrganization(
        [Description("The organization id.")] Guid organizationId,
        [Description("Only the fields to change.")] OrganizationFields changes
    )
    {
        var existing = (await organizations.GetByIdAsync(organizationId)).OrNotFound(
            OrganizationNotFound
        );
        return (
            await organizations.UpdateAsync(organizationId, ToRequest(changes, existing))
        ).Unwrap(OrganizationNotFound);
    }

    /// <summary>השדות ששלח הסוכן, ומה שלא שלח נלקח מהארגון הקיים. ביצירה אין ארגון קיים.</summary>
    private static OrganizationRequest ToRequest(
        OrganizationFields changes,
        Organization? existing
    ) =>
        new(
            Name: changes.Name ?? existing?.Name,
            Type: changes.Type ?? existing?.Type,
            Website: changes.Website ?? existing?.Website,
            CareersUrl: changes.CareersUrl ?? existing?.CareersUrl,
            LinkedIn: changes.LinkedIn ?? existing?.LinkedIn,
            Industry: changes.Industry ?? existing?.Industry,
            Phone: changes.Phone ?? existing?.Phone,
            Email: changes.Email ?? existing?.Email,
            Notes: changes.Notes ?? existing?.Notes
        );
}
