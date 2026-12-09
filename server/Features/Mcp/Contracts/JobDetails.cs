using Server.Features.Activities.Entities;
using Server.Features.Applications.Entities;

namespace Server.Features.Mcp.Contracts;

/// <summary>משרה עם השמות של מה שמקושר אליה, והפעולות שנרשמו עליה.</summary>
public record JobDetails(
    JobApplication Job,
    string? AgencyName,
    string? PlatformName,
    IReadOnlyList<JobPersonDetails> People,
    IReadOnlyList<Activity> Activities
);

/// <summary>אדם במשרה: מי הוא, ומה התפקיד שלו בה.</summary>
public record JobPersonDetails(Guid PersonId, string Name, JobRole Role);
