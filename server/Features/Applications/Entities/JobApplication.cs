namespace Server.Features.Applications.Entities;

public record JobApplication
{
    public const int MaxNameLength = 200;
    public Guid Id { get; init; }

    /// <summary>החברה המעסיקה. null = חברה לא ידועה (למשל בפוסט שלא מציין אותה).</summary>
    public Guid? EmployerId { get; init; }

    /// <summary>שם החברה, לתצוגה. לא נשמר במשרה: ממולא בקריאה מטבלת החברות.</summary>
    public string? EmployerName { get; init; }
    public required string Role { get; init; }
    public DateOnly AppliedAt { get; init; }

    /// <summary>שעת ההגשה לפי שעון ישראל, אם ידועה.</summary>
    public TimeOnly? AppliedTime { get; init; }

    /// <summary>איפה מצאתי את המשרה.</summary>
    public Guid? PlatformId { get; init; }

    /// <summary>חברת ההשמה שדרכה המשרה מתנהלת, אם יש.</summary>
    public Guid? AgencyId { get; init; }

    /// <summary>מי פרסם את המשרה. null = לא ידוע.</summary>
    public JobPublisher? Publisher { get; init; }

    /// <summary>הקישור שבו מצאתי את המשרה: המודעה, הפוסט, או קישור שהמגייסת שלחה.</summary>
    public string? Url { get; init; }

    /// <summary>מודעה, פוסט או פנייה. null במשרות ישנות ובפלטפורמות שאין להן סוגים.</summary>
    public PostingKind? PostingKind { get; init; }
    public ApplyMethod? ApplyMethod { get; init; }

    /// <summary>דף ההגשה, כשהגשתי באתר חיצוני.</summary>
    public string? ApplyUrl { get; init; }

    /// <summary>לאן שלחתי, כשהגשתי בהודעה, בוואטסאפ או במייל: כתובת, טלפון או שם.</summary>
    public string? AppliedTo { get; init; }

    /// <summary>עיר.</summary>
    public string? Location { get; init; }
    public WorkMode? WorkMode { get; init; }

    /// <summary>הטקסט המלא של המודעה, הפוסט או הפנייה. נפרד מההערות.</summary>
    public string? Description { get; init; }
    public string? Salary { get; init; }
    public string? NextAction { get; init; }
    public DateOnly? NextActionAt { get; init; }
    public string? Notes { get; init; }
    public ApplicationStatus Status { get; init; }
    public IReadOnlyList<StatusChange> History { get; init; } = [];

    /// <summary>האנשים שמעורבים במשרה, כל אחד עם התפקיד שלו בה.</summary>
    public List<JobPerson> People { get; init; } = [];
    public DateTimeOffset CreatedAt { get; init; }
    public DateTimeOffset UpdatedAt { get; init; }
}
