namespace Server.Features.Applications.Entities;

/// <summary>
/// אדם שמעורב במשרה, והתפקיד שלו בה. אותו אדם יכול להיות בתפקיד אחר בכל משרה.
/// מי הוא (איפה הוא עובד) נשמר על האדם עצמו.
/// </summary>
public record JobPerson
{
    public Guid ApplicationId { get; init; }
    public Guid PersonId { get; init; }
    public JobRole Role { get; init; }
}
