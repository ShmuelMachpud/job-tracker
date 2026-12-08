namespace Server.Features.Applications.Entities;

/// <summary>
/// איש קשר שמקושר למשרה. למשרה יכולים להיות כמה, ולכל היותר אחד מהם מסומן כערוץ:
/// מי שדרכו הגעתי למשרה.
/// </summary>
public record ApplicationContact
{
    public Guid ApplicationId { get; init; }
    public Guid RecruiterId { get; init; }
    public bool IsChannel { get; init; }
}
