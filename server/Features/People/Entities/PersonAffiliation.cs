namespace Server.Features.People.Entities;

/// <summary>
/// איפה האדם נמצא: קבוע, ולא תלוי במשרה. מה שהוא עשה במשרה מסוימת נשמר בתפקיד שלו במשרה (JobRole).
/// </summary>
public enum PersonAffiliation
{
    /// <summary>עובד בארגון: חברה או חברת השמה. הארגון יכול להיות עוד לא ידוע.</summary>
    Employee,

    /// <summary>עצמאי, למשל מגייס עצמאי (הד־האנטר).</summary>
    Freelance,

    /// <summary>היכרות אישית, לא דרך ארגון.</summary>
    Personal,
}
