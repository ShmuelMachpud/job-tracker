using Server.Features.Recruiters.Entities;

namespace Server.Features.Recruiters.Contracts;

/// <summary>
/// מה שהאתר שולח ביצירה ובעדכון של איש קשר.
/// חברה וחברת השמה: מזהה של פריט קיים, או שם (קיים או חדש). ראו CatalogLinks.
/// "קשר אחרון" לא נשלח: הוא מחושב מיומן הקשר.
/// </summary>
public record RecruiterRequest(
    string? Name,
    RecruiterKind? Kind,
    Guid? AgencyId,
    string? AgencyName,
    Guid? CompanyId,
    string? CompanyName,
    string? Title,
    string? Phone,
    string? Email,
    string? LinkedIn,
    string? Notes,
    string? NextAction,
    DateOnly? NextActionAt
);
