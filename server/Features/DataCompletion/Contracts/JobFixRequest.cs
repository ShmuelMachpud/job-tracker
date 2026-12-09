using Server.Features.Applications.Contracts;

namespace Server.Features.DataCompletion.Contracts;

/// <summary>
/// תיקון מהיר של משרה ממסך השלמת הנתונים. רק מה שנשלח משתנה, וכל השאר נשאר כמו שהוא.
/// חברה: מזהה של ארגון קיים, או שם (קיים או חדש). ראו OrganizationLinks.
/// Person: אדם שנוסף למשרה עם התפקיד שלו בה.
/// ResolvedNoteLine: שורה שנשארה בהערות מההסבות ("מקור: ..." או "איש קשר: ...") ומוסרת מהן,
/// כי הפכה לשדה אמיתי או כי כבר לא צריך אותה.
/// </summary>
public record JobFixRequest(
    Guid? EmployerId,
    string? EmployerName,
    Guid? PlatformId,
    string? Url,
    JobPersonRequest? Person,
    string? ResolvedNoteLine
);
