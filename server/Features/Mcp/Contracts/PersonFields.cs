using System.ComponentModel;
using Server.Features.People.Entities;

namespace Server.Features.Mcp.Contracts;

/// <summary>
/// פרטי אדם שהסוכן שולח ב־add_person וב־update_person.
/// ב־update_person: שדה שלא נשלח (null) נשאר כמו שהוא, ומחרוזת ריקה מוחקת את הערך.
/// </summary>
public record PersonFields(
    [property: Description("Full name. Required when adding a person.")] string? Name = null,
    [property: Description(
        "employee (works at an organization), freelance (independent recruiter), personal (a personal contact)."
    )]
        PersonAffiliation? Affiliation = null,
    [property: Description(
        "Organization the person works at. An existing organization with this name is reused, otherwise a new employer is created."
    )]
        string? OrganizationName = null,
    [property: Description("Job title, e.g. 'Technical Recruiter'.")] string? Title = null,
    string? Phone = null,
    string? Email = null,
    [property: Description("Full LinkedIn profile URL.")] string? LinkedIn = null,
    string? Notes = null,
    [property: Description("The next thing to do with this person.")] string? NextAction = null,
    [property: Description("Date of the next action (yyyy-MM-dd).")] DateOnly? NextActionAt = null
);
