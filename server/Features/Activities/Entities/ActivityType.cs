namespace Server.Features.Activities.Entities;

/// <summary>מה קרה בפעולה.</summary>
public enum ActivityType
{
    /// <summary>שלחתי קורות חיים. על משרה שעוד לא הוגשה, מעדכן אותה ל"הוגש".</summary>
    SentCv,
    SentMessage,
    ReceivedMessage,
    ConnectionRequestSent,
    ConnectionAccepted,
    PhoneCall,
    Interview,

    /// <summary>קיבלתי תשובה, חיובית או שלילית. הפרטים בתקציר.</summary>
    ReceivedAnswer,
    Other,
}
