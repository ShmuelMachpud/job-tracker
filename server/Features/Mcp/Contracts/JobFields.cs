using System.ComponentModel;
using Server.Features.Applications.Entities;

namespace Server.Features.Mcp.Contracts;

/// <summary>
/// פרטי משרה שהסוכן שולח ב־add_job וב־update_job.
/// ב־update_job: שדה שלא נשלח (null) נשאר כמו שהוא, ומחרוזת ריקה מוחקת את הערך.
/// התיאורים באנגלית, כי הם מיועדים לסוכן.
/// </summary>
public record JobFields(
    [property: Description("Job title, e.g. 'Backend Developer'. Required when adding a job.")]
        string? Role = null,
    [property: Description(
        "Hiring company name. An existing organization with this name is reused, otherwise a new employer is created."
    )]
        string? EmployerName = null,
    [property: Description(
        "Recruitment agency name, if the job came through one. Reused or created like EmployerName."
    )]
        string? AgencyName = null,
    [property: Description(
        "Platform where the job was found, by name exactly as in list_platforms (e.g. 'LinkedIn')."
    )]
        string? PlatformName = null,
    [property: Description("Date the CV was sent (yyyy-MM-dd). Defaults to today when adding.")]
        DateOnly? AppliedAt = null,
    [property: Description("Time the CV was sent (HH:mm), if known.")] TimeOnly? AppliedTime = null,
    [property: Description("Link to the job ad or post.")] string? Url = null,
    [property: Description(
        "LinkedIn platform only: listing (a job ad), post (someone's post), outreach (a recruiter contacted me)."
    )]
        PostingKind? PostingKind = null,
    [property: Description(
        "How the CV was sent. Required for submitted jobs on LinkedIn, except outreach."
    )]
        ApplyMethod? ApplyMethod = null,
    [property: Description("Link to the external application page, if different from Url.")]
        string? ApplyUrl = null,
    [property: Description("Where or to whom the CV was sent, e.g. an email address.")]
        string? AppliedTo = null,
    [property: Description(
        "Who published the job. 'person' requires a person with role 'publisher' on the job."
    )]
        JobPublisher? Publisher = null,
    [property: Description("City or area.")] string? Location = null,
    WorkMode? WorkMode = null,
    [property: Description("Job description text.")] string? Description = null,
    string? Salary = null,
    [property: Description(
        "The next thing to do for this job, e.g. 'Follow up with the recruiter'."
    )]
        string? NextAction = null,
    [property: Description("Date of the next action (yyyy-MM-dd).")] DateOnly? NextActionAt = null,
    string? Notes = null
);
