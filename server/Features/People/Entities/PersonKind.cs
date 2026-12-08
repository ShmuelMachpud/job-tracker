namespace Server.Features.People.Entities;

/// <summary>
/// סוג איש הקשר. השמות נשמרים במסד כטקסט, ולכן הם נשארו כמו שהיו כשאנשי הקשר נקראו "מגייסים".
/// </summary>
public enum PersonKind
{
    /// <summary>מגייסת בתוך החברה המגייסת.</summary>
    Internal,

    /// <summary>מגייסת בחברת השמה. מקושרת לחברת ההשמה (AgencyId).</summary>
    Agency,

    /// <summary>עובד בחברה שמעביר קורות חיים.</summary>
    Referrer,

    /// <summary>ראש הצוות או המנהל שמגייס לעצמו.</summary>
    HiringManager,
}
