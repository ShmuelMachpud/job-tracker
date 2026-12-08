namespace Server.Features.Applications.Entities;

public enum ApplicationStatus
{
    NotApplied,
    Applied,

    /// <summary>החברה אישרה שקורות החיים התקבלו. עוד לא תגובה של ממש.</summary>
    CvReceived,
    Screening,
    Interview,
    HomeTask,
    Offer,
    Rejected,
    NoResponse,

    /// <summary>מגייסת פנתה, עוד לא הגשתי.</summary>
    RecruiterOutreach,

    /// <summary>לא מעניין אותי. נשמר כדי לזכור את המגייסת והחברה.</summary>
    NotRelevant,
}
