namespace Server.Features.Catalogs.Entities;

/// <summary>
/// התבנית של פלטפורמה, קבועה בקוד. פלטפורמה חדשה מתבנית קיימת לא דורשת פיתוח.
/// </summary>
public enum PlatformTemplate
{
    /// <summary>מודעה, פוסט בפיד, פנייה של מגייסת.</summary>
    LinkedIn,

    /// <summary>לוח משרות: AllJobs, Jobspace, דרושים.</summary>
    JobBoard,

    /// <summary>הודעה בקבוצה, למשל וואטסאפ.</summary>
    MessageGroup,

    /// <summary>סוכן AI שמציע משרות, למשל Instinct.</summary>
    AiAgent,

    /// <summary>מודעה באתר הקריירה של החברה.</summary>
    CompanySite,
}
