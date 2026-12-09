namespace Server.Features.Applications.Entities;

/// <summary>מה אדם עשה במשרה מסוימת.</summary>
public enum JobRole
{
    /// <summary>פרסם את המשרה, למשל בפוסט בלינקדאין.</summary>
    Publisher,

    /// <summary>מגייס: בחברה עצמה, בחברת השמה או עצמאי.</summary>
    Recruiter,

    /// <summary>עובד בחברה שמעביר קורות חיים.</summary>
    Referrer,

    /// <summary>ראש הצוות או המנהל שמגייס לעצמו.</summary>
    HiringManager,
}
