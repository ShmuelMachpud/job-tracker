using System.ComponentModel;
using ModelContextProtocol;
using ModelContextProtocol.Server;
using Server.Features.Activities.Contracts;
using Server.Features.Activities.Services;
using Server.Features.Applications.Contracts;
using Server.Features.Applications.Entities;
using Server.Features.Applications.Services;
using Server.Features.Catalogs.Services;
using Server.Features.Mcp.Contracts;
using Server.Features.Mcp.Helpers;
using Server.Features.Organizations.Services;
using Server.Features.People.Services;

namespace Server.Features.Mcp.Tools;

/// <summary>
/// כלים למשרות. כל כלי עובר דרך IApplicationService, כמו האתר,
/// ולכן כל הכללים נשמרים: היסטוריית סטטוסים, "שלחתי קו״ח" אוטומטי, בדיקות של סוג המשרה.
/// </summary>
[McpServerToolType]
public class JobTools(
    IApplicationService jobs,
    IPersonService people,
    OrganizationService organizations,
    PlatformService platforms,
    IActivityService activities
)
{
    private const string JobNotFound = "המשרה לא נמצאה. חפש אותה עם search או list_jobs.";

    [McpServerTool(Name = "get_job", ReadOnly = true)]
    [Description(
        "Get all the details of one job: its people with their roles, and the activities logged on it."
    )]
    public async Task<JobDetails> GetJob([Description("The job id.")] Guid jobId)
    {
        var job = (await jobs.GetByIdAsync(jobId)).OrNotFound(JobNotFound);
        var allPeople = (await people.GetAllAsync()).ToDictionary(p => p.Id, p => p.Name);

        return new JobDetails(
            job,
            job.AgencyId is { } agencyId
                ? (await organizations.GetByIdAsync(agencyId))?.Name
                : null,
            job.PlatformId is { } platformId
                ? (await platforms.GetByIdAsync(platformId))?.Name
                : null,
            [
                .. job.People.Select(p => new JobPersonDetails(
                    p.PersonId,
                    allPeople.GetValueOrDefault(p.PersonId, "?"),
                    p.Role
                )),
            ],
            [
                .. (await activities.GetAllAsync())
                    .Where(a => a.ApplicationId == jobId)
                    .OrderByDescending(a => a.Date),
            ]
        );
    }

    [McpServerTool(Name = "add_job", Destructive = false)]
    [Description(
        "Add a new job. Search first, to make sure it does not exist yet. "
            + "A job added as 'applied' (the default) automatically logs a 'sent CV' activity, so do not log one yourself. "
            + "An 'outreach' job (a recruiter contacted me) starts as 'recruiterOutreach' and needs outreachSummary "
            + "and a person with role 'recruiter'."
    )]
    public async Task<JobApplication> AddJob(
        [Description("The job's details. Role is required.")] JobFields job,
        [Description("Starting status. Default: 'applied', or 'recruiterOutreach' for outreach.")]
            ApplicationStatus? status = null,
        [Description(
            "People on this job and their role in it. Get person ids from search or add_person."
        )]
            IReadOnlyList<JobPersonRequest>? people = null,
        [Description(
            "For outreach only: a summary of the recruiter's message. Logged as a received message."
        )]
            string? outreachSummary = null
    )
    {
        var details = await ToDetailsAsync(job, existing: null, people);
        var result = await jobs.CreateAsync(
            new CreateApplicationRequest(details, status, outreachSummary)
        );
        return result.Unwrap(JobNotFound);
    }

    [McpServerTool(Name = "update_job", Idempotent = true)]
    [Description(
        "Update some details of a job. Only the fields you send change; send an empty string to clear a text field. "
            + "To change the status use change_job_status, and to add a person use link_person_to_job."
    )]
    public async Task<JobApplication> UpdateJob(
        [Description("The job id.")] Guid jobId,
        [Description("Only the fields to change.")] JobFields changes
    )
    {
        var existing = (await jobs.GetByIdAsync(jobId)).OrNotFound(JobNotFound);
        var details = await ToDetailsAsync(changes, existing, people: null);
        return (await jobs.UpdateAsync(jobId, details)).Unwrap(JobNotFound);
    }

    [McpServerTool(Name = "change_job_status", Idempotent = true)]
    [Description("Change a job's status. The change is recorded in the job's status history.")]
    public async Task<JobApplication> ChangeJobStatus(
        [Description("The job id.")] Guid jobId,
        ApplicationStatus status
    ) => (await jobs.ChangeStatusAsync(jobId, new ChangeStatusRequest(status))).Unwrap(JobNotFound);

    [McpServerTool(Name = "link_person_to_job", Idempotent = true)]
    [Description(
        "Connect a person to a job with a role (publisher, recruiter, referrer, hiringManager). "
            + "If the person is already on the job, only the role changes."
    )]
    public async Task<JobApplication> LinkPersonToJob(
        [Description("The job id.")] Guid jobId,
        [Description("The person id. Get it from search or add_person.")] Guid personId,
        JobRole role
    )
    {
        var existing = (await jobs.GetByIdAsync(jobId)).OrNotFound(JobNotFound);
        List<JobPersonRequest> jobPeople =
        [
            .. existing
                .People.Where(p => p.PersonId != personId)
                .Select(p => new JobPersonRequest(p.PersonId, p.Role)),
            new JobPersonRequest(personId, role),
        ];

        var details = await ToDetailsAsync(new JobFields(), existing, jobPeople);
        return (await jobs.UpdateAsync(jobId, details)).Unwrap(JobNotFound);
    }

    [McpServerTool(Name = "set_job_next_action", Idempotent = true)]
    [Description(
        "Set or clear the next thing to do for a job. Send no action to clear it (e.g. when it was done)."
    )]
    public async Task<JobApplication> SetJobNextAction(
        [Description("The job id.")] Guid jobId,
        [Description("What to do next. Empty or missing = clear.")] string? action = null,
        [Description("When (yyyy-MM-dd).")] DateOnly? at = null
    ) =>
        (await jobs.SetNextActionAsync(jobId, new NextActionUpdate(action, at))).Unwrap(
            JobNotFound
        );

    /// <summary>
    /// בונה את בקשת העדכון המלאה: השדות ששלח הסוכן, ומה שלא שלח נלקח מהמשרה הקיימת.
    /// ביצירה אין משרה קיימת, ושדה שלא נשלח נשאר ריק.
    /// people: null = האנשים במשרה לא משתנים.
    /// </summary>
    private async Task<ApplicationDetailsRequest> ToDetailsAsync(
        JobFields changes,
        JobApplication? existing,
        IReadOnlyList<JobPersonRequest>? people
    ) =>
        new(
            EmployerId: changes.EmployerName is null ? existing?.EmployerId : null,
            EmployerName: changes.EmployerName,
            Role: changes.Role ?? existing?.Role,
            AppliedAt: changes.AppliedAt ?? existing?.AppliedAt,
            AppliedTime: changes.AppliedTime ?? existing?.AppliedTime,
            PlatformId: changes.PlatformName is { } name
                ? await PlatformIdAsync(name)
                : existing?.PlatformId,
            AgencyId: changes.AgencyName is null ? existing?.AgencyId : null,
            AgencyName: changes.AgencyName,
            Publisher: changes.Publisher ?? existing?.Publisher,
            Url: changes.Url ?? existing?.Url,
            PostingKind: changes.PostingKind ?? existing?.PostingKind,
            ApplyMethod: changes.ApplyMethod ?? existing?.ApplyMethod,
            ApplyUrl: changes.ApplyUrl ?? existing?.ApplyUrl,
            AppliedTo: changes.AppliedTo ?? existing?.AppliedTo,
            Location: changes.Location ?? existing?.Location,
            WorkMode: changes.WorkMode ?? existing?.WorkMode,
            Description: changes.Description ?? existing?.Description,
            Salary: changes.Salary ?? existing?.Salary,
            NextAction: changes.NextAction ?? existing?.NextAction,
            NextActionAt: changes.NextActionAt ?? existing?.NextActionAt,
            Notes: changes.Notes ?? existing?.Notes,
            People: people
                ?? existing?.People.Select(p => new JobPersonRequest(p.PersonId, p.Role)).ToList()
        );

    /// <summary>הסוכן שולח שם של פלטפורמה ולא מזהה. שם ריק = בלי פלטפורמה.</summary>
    private async Task<Guid?> PlatformIdAsync(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
            return null;

        var all = await platforms.GetAllAsync();
        var platform = all.FirstOrDefault(p =>
            string.Equals(p.Name, name.Trim(), StringComparison.OrdinalIgnoreCase)
        );

        return platform?.Id
            ?? throw new McpException(
                $"אין פלטפורמה בשם \"{name}\". הפלטפורמות הקיימות: {string.Join(", ", all.Select(p => p.Name))}"
            );
    }
}
