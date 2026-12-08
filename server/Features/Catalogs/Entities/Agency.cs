namespace Server.Features.Catalogs.Entities;

/// <summary>חברת השמה. המגייסות שלה הן אנשי קשר שמקושרים אליה.</summary>
public record Agency : ICatalogItem
{
    public const int MaxNameLength = 200;
    public Guid Id { get; init; }
    public required string Name { get; init; }
    public string? Website { get; init; }
    public string? LinkedIn { get; init; }
    public string? Phone { get; init; }
    public string? Email { get; init; }
    public string? Notes { get; init; }
    public DateTimeOffset CreatedAt { get; init; }
    public DateTimeOffset UpdatedAt { get; init; }
}
