using Server.Models;

namespace Server.Contracts;

/// <summary>
/// יצירת משרה: הפרטים שלה, ובאיזה סטטוס היא מתחילה.
/// בעדכון אין סטטוס, כי שינוי סטטוס עובר בנתיב נפרד ונרשם בהיסטוריה.
/// OutreachSummary: בפנייה של מגייסת, סיכום ההודעה. נרשם ביומן הקשר שלה.
/// </summary>
public record CreateApplicationRequest(
    ApplicationDetailsRequest? Details,
    ApplicationStatus? Status,
    string? OutreachSummary = null
);
