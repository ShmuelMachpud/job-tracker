namespace Server.Models;

public record JobApplication
{
    public const int MaxNameLength = 200;
    public Guid Id { get; init; }

    /// <summary>החברה המגייסת. null = חברה לא ידועה (למשל בפוסט שלא מציין אותה).</summary>
    public Guid? CompanyId { get; init; }

    /// <summary>שם החברה, לתצוגה. לא נשמר במשרה: ממולא בקריאה מטבלת החברות.</summary>
    public string? CompanyName { get; init; }
    public required string Role { get; init; }
    public DateOnly AppliedAt { get; init; }

    /// <summary>שעת ההגשה לפי שעון ישראל, אם ידועה.</summary>
    public TimeOnly? AppliedTime { get; init; }

    /// <summary>איפה מצאתי את המשרה.</summary>
    public Guid? PlatformId { get; init; }

    /// <summary>חברת ההשמה שדרכה המשרה מתנהלת, אם יש.</summary>
    public Guid? AgencyId { get; init; }
    public string? Url { get; init; }
    public string? Salary { get; init; }
    public string? NextAction { get; init; }
    public DateOnly? NextActionAt { get; init; }
    public string? Notes { get; init; }
    public ApplicationStatus Status { get; init; }
    public IReadOnlyList<StatusChange> History { get; init; } = [];

    /// <summary>אנשי הקשר של המשרה. לכל היותר אחד מסומן כערוץ.</summary>
    public List<ApplicationContact> Contacts { get; init; } = [];
    public DateTimeOffset CreatedAt { get; init; }
    public DateTimeOffset UpdatedAt { get; init; }
}
