namespace Server.Models;

public enum ApplicationStatus
{
    NotApplied,
    Applied,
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
