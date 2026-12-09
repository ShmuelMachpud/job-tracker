namespace Server.Features.Applications.Entities;

/// <summary>מי פרסם את המשרה. "מפרסם" הוא תפקיד במשרה, לא סוג של ארגון.</summary>
public enum JobPublisher
{
    /// <summary>החברה המעסיקה עצמה.</summary>
    Employer,

    /// <summary>חברת ההשמה של המשרה.</summary>
    Agency,

    /// <summary>אדם, למשל בפוסט. האדם עצמו שמור במשרה בתפקיד "מפרסם".</summary>
    Person,
}
