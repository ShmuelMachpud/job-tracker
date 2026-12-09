namespace Server.Features.Mcp.Contracts;

/// <summary>
/// תוצאה אחת בחיפוש. Kind: job, person או organization.
/// Details: מידע קצר שעוזר לזהות, למשל החברה של אדם או הסטטוס של משרה.
/// </summary>
public record SearchHit(string Kind, Guid Id, string Name, string? Details);
