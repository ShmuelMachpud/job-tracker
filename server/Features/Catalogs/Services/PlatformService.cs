using Server.Common;
using Server.Features.Catalogs.Contracts;
using Server.Features.Catalogs.Data;
using Server.Features.Catalogs.Entities;

namespace Server.Features.Catalogs.Services;

public class PlatformService(ICatalogRepository<Platform> repository, TimeProvider time)
    : CatalogService<Platform, PlatformRequest>(repository, time)
{
    protected override string ItemLabel => "פלטפורמה";
    protected override int MaxNameLength => Platform.MaxNameLength;

    protected override string? NameOf(PlatformRequest request) => request.Name;

    protected override Platform Create(Guid id, DateTimeOffset now) =>
        new()
        {
            Id = id,
            Name = "",
            CreatedAt = now,
        };

    protected override Platform Apply(Platform item, PlatformRequest request, DateTimeOffset now) =>
        item with
        {
            Name = request.Name!.Trim(),
            Template = request.Template!.Value,
            Website = Text.Clean(request.Website),
            Notes = Text.Clean(request.Notes),
            IsActive = request.IsActive ?? true,
            UpdatedAt = now,
        };

    protected override void Validate(PlatformRequest request, Dictionary<string, string[]> errors)
    {
        if (request.Template is null)
            errors["template"] = ["חובה לבחור תבנית"];
        Text.ValidateUrl(errors, "website", request.Website);
    }
}
