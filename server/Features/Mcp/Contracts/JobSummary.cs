using Server.Features.Applications.Entities;

namespace Server.Features.Mcp.Contracts;

/// <summary>משרה בקצרה, לרשימות. את כל הפרטים מחזיר get_job.</summary>
public record JobSummary(
    Guid Id,
    string? Employer,
    string Role,
    ApplicationStatus Status,
    DateOnly AppliedAt,
    string? NextAction,
    DateOnly? NextActionAt
)
{
    public static JobSummary From(JobApplication job) =>
        new(
            job.Id,
            job.EmployerName,
            job.Role,
            job.Status,
            job.AppliedAt,
            job.NextAction,
            job.NextActionAt
        );
}
