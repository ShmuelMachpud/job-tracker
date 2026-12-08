using Server.Features.Applications.Entities;

namespace Server.Features.Applications.Contracts;

/// <summary>
/// פרטי משרה ביצירה ובעדכון.
/// חברה וחברת השמה: מזהה של פריט קיים, או שם (קיים או חדש). ראו OrganizationLinks.
/// בלי חברה = חברה לא ידועה.
/// </summary>
public record ApplicationDetailsRequest(
    Guid? CompanyId,
    string? CompanyName,
    string? Role,
    DateOnly? AppliedAt,
    TimeOnly? AppliedTime,
    Guid? PlatformId,
    Guid? AgencyId,
    string? AgencyName,
    string? Url,
    PostingKind? PostingKind,
    ApplyMethod? ApplyMethod,
    string? ApplyUrl,
    string? AppliedTo,
    string? Location,
    WorkMode? WorkMode,
    string? Description,
    string? Salary,
    string? NextAction,
    DateOnly? NextActionAt,
    string? Notes,
    IReadOnlyList<JobPersonRequest>? People
);

/// <summary>אדם במשרה, והתפקיד שלו בה.</summary>
public record JobPersonRequest(Guid? PersonId, JobRole? Role);
