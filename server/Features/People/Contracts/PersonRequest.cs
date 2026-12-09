using Server.Features.People.Entities;

namespace Server.Features.People.Contracts;

/// <summary>
/// מה שהאתר שולח ביצירה ובעדכון של אדם.
/// ארגון: מזהה של ארגון קיים, או שם (קיים או חדש). ראו OrganizationLinks.
/// "קשר אחרון" לא נשלח: הוא מחושב מהפעולות מול האדם.
/// </summary>
public record PersonRequest(
    string? Name,
    PersonAffiliation? Affiliation,
    Guid? OrganizationId,
    string? OrganizationName,
    string? Title,
    string? Phone,
    string? Email,
    string? LinkedIn,
    string? Notes,
    string? NextAction,
    DateOnly? NextActionAt
);
