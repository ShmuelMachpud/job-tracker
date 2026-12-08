namespace Server.Features.Applications.Entities;

/// <summary>
/// סוג המשרה בתוך הפלטפורמה. כרגע רק לפלטפורמות בתבנית לינקדאין.
/// הסוג קובע אילו שדות חובה ואיזה טופס מוצג.
/// </summary>
public enum PostingKind
{
    /// <summary>מודעת משרה מעמוד המשרות.</summary>
    Listing,

    /// <summary>פוסט בפיד.</summary>
    Post,

    /// <summary>מגייסת פנתה אליי בהודעה.</summary>
    Outreach,
}

/// <summary>איך הגשתי מועמדות.</summary>
public enum ApplyMethod
{
    /// <summary>הגשה בתוך לינקדאין.</summary>
    EasyApply,

    /// <summary>אתר חיצוני: אתר החברה, מערכת גיוס או אתר של חברת השמה.</summary>
    ExternalSite,

    /// <summary>הודעה פרטית בלינקדאין.</summary>
    LinkedInMessage,
    WhatsApp,
    Email,
    Other,
}

public enum WorkMode
{
    Office,
    Hybrid,
    Remote,
}
