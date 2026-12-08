namespace Server.Features.Organizations.Entities;

/// <summary>
/// סוג הארגון. קובע באיזו לשונית הוא מוצג ומה מוצע כשבוחרים ארגון במשרה,
/// אבל לא מגביל: ארגון מכל סוג יכול להיות מקושר לכל תפקיד במשרה.
/// </summary>
public enum OrganizationType
{
    /// <summary>חברה מעסיקה: החברה שבה המשרה עצמה.</summary>
    Employer,

    /// <summary>חברת השמה: מגייסת בשביל חברות אחרות.</summary>
    Agency,
}
