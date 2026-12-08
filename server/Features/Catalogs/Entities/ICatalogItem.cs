namespace Server.Features.Catalogs.Entities;

/// <summary>פריט ברשימה מנוהלת עם שם ייחודי: חברה, חברת השמה, פלטפורמה.</summary>
public interface ICatalogItem
{
    Guid Id { get; }
    string Name { get; }
}
