using Server.Features.Activities.Entities;
using Server.Features.People.Entities;

namespace Server.Features.Mcp.Contracts;

/// <summary>אדם עם שם הארגון שלו, המשרות שהוא מקושר אליהן, והפעולות מולו.</summary>
public record PersonDetails(
    Person Person,
    string? OrganizationName,
    IReadOnlyList<JobSummary> Jobs,
    IReadOnlyList<Activity> Activities
);
