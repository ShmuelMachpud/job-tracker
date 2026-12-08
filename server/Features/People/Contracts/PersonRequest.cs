using Server.Features.People.Entities;

namespace Server.Features.People.Contracts;

/// <summary>
/// מה שהאתר שולח ביצירה ובעדכון של איש קשר.
/// חברה וחברת השמה: מזהה של פריט קיים, או שם (קיים או חדש). ראו CatalogLinks.
/// "קשר אחרון" לא נשלח: הוא מחושב מיומן הקשר.
/// </summary>
public record PersonRequest(
    string? Name,
    PersonKind? Kind,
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
