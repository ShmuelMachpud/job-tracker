using System.ComponentModel;
using ModelContextProtocol.Server;
using Server.Features.Activities.Contracts;
using Server.Features.Activities.Services;
using Server.Features.Applications.Services;
using Server.Features.Mcp.Contracts;
using Server.Features.Mcp.Helpers;
using Server.Features.Organizations.Services;
using Server.Features.People.Contracts;
using Server.Features.People.Entities;
using Server.Features.People.Services;

namespace Server.Features.Mcp.Tools;

/// <summary>כלים לאנשים: מגייסות, עובדים בחברות ואנשי קשר. עוברים דרך IPersonService, כמו האתר.</summary>
[McpServerToolType]
public class PersonTools(
    IPersonService people,
    OrganizationService organizations,
    IApplicationService jobs,
    IActivityService activities
)
{
    private const string PersonNotFound = "האדם לא נמצא. חפש אותו עם search.";

    [McpServerTool(Name = "get_person", ReadOnly = true)]
    [Description(
        "Get all the details of one person: their organization, the jobs they are on, and the activities with them."
    )]
    public async Task<PersonDetails> GetPerson([Description("The person id.")] Guid personId)
    {
        var person = (await people.GetByIdAsync(personId)).OrNotFound(PersonNotFound);

        return new PersonDetails(
            person,
            person.OrganizationId is { } organizationId
                ? (await organizations.GetByIdAsync(organizationId))?.Name
                : null,
            [
                .. (await jobs.GetAllAsync())
                    .Where(j => j.People.Any(p => p.PersonId == personId))
                    .Select(JobSummary.From),
            ],
            [
                .. (await activities.GetAllAsync())
                    .Where(a => a.PersonId == personId)
                    .OrderByDescending(a => a.Date),
            ]
        );
    }

    [McpServerTool(Name = "add_person", Destructive = false)]
    [Description(
        "Add a new person (recruiter, company employee, or a personal contact). "
            + "Search first: a person with the same LinkedIn profile is rejected as a duplicate."
    )]
    public async Task<Person> AddPerson(
        [Description("The person's details. Name is required.")] PersonFields person
    ) => (await people.CreateAsync(ToRequest(person, existing: null))).Unwrap(PersonNotFound);

    [McpServerTool(Name = "update_person", Idempotent = true)]
    [Description(
        "Update some details of a person. Only the fields you send change; send an empty string to clear a text field."
    )]
    public async Task<Person> UpdatePerson(
        [Description("The person id.")] Guid personId,
        [Description("Only the fields to change.")] PersonFields changes
    )
    {
        var existing = (await people.GetByIdAsync(personId)).OrNotFound(PersonNotFound);
        return (await people.UpdateAsync(personId, ToRequest(changes, existing))).Unwrap(
            PersonNotFound
        );
    }

    [McpServerTool(Name = "set_person_next_action", Idempotent = true)]
    [Description(
        "Set or clear the next thing to do with a person. Send no action to clear it (e.g. when it was done)."
    )]
    public async Task<Person> SetPersonNextAction(
        [Description("The person id.")] Guid personId,
        [Description("What to do next. Empty or missing = clear.")] string? action = null,
        [Description("When (yyyy-MM-dd).")] DateOnly? at = null
    ) =>
        (await people.SetNextActionAsync(personId, new NextActionUpdate(action, at))).Unwrap(
            PersonNotFound
        );

    /// <summary>השדות ששלח הסוכן, ומה שלא שלח נלקח מהאדם הקיים. ביצירה אין אדם קיים.</summary>
    private static PersonRequest ToRequest(PersonFields changes, Person? existing) =>
        new(
            Name: changes.Name ?? existing?.Name,
            Affiliation: changes.Affiliation ?? existing?.Affiliation,
            OrganizationId: changes.OrganizationName is null ? existing?.OrganizationId : null,
            OrganizationName: changes.OrganizationName,
            Title: changes.Title ?? existing?.Title,
            Phone: changes.Phone ?? existing?.Phone,
            Email: changes.Email ?? existing?.Email,
            LinkedIn: changes.LinkedIn ?? existing?.LinkedIn,
            Notes: changes.Notes ?? existing?.Notes,
            NextAction: changes.NextAction ?? existing?.NextAction,
            NextActionAt: changes.NextActionAt ?? existing?.NextActionAt
        );
}
