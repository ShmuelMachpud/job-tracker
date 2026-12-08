using Server.Common;
using Server.Features.Catalogs.Data;
using Server.Features.Catalogs.Services;
using Server.Features.Organizations.Contracts;
using Server.Features.Organizations.Entities;

namespace Server.Features.Organizations.Services;

public class OrganizationService(ICatalogRepository<Organization> repository, TimeProvider time)
    : CatalogService<Organization, OrganizationRequest>(repository, time)
{
    protected override string ItemLabel => "ארגון";
    protected override int MaxNameLength => Organization.MaxNameLength;

    protected override string? NameOf(OrganizationRequest request) => request.Name;

    protected override Organization Create(Guid id, DateTimeOffset now) =>
        new()
        {
            Id = id,
            Name = "",
            CreatedAt = now,
        };

    protected override Organization Apply(
        Organization item,
        OrganizationRequest request,
        DateTimeOffset now
    ) =>
        item with
        {
            Name = request.Name!.Trim(),
            Type = request.Type!.Value,
            Website = Text.Clean(request.Website),
            CareersUrl = Text.Clean(request.CareersUrl),
            LinkedIn = Text.Clean(request.LinkedIn),
            Industry = Text.Clean(request.Industry),
            Phone = Text.Clean(request.Phone),
            Email = Text.Clean(request.Email),
            Notes = Text.Clean(request.Notes),
            UpdatedAt = now,
        };

    protected override void Validate(
        OrganizationRequest request,
        Dictionary<string, string[]> errors
    )
    {
        if (request.Type is null)
            errors["type"] = ["חובה לבחור סוג"];
        Text.ValidateUrl(errors, "website", request.Website);
        Text.ValidateUrl(errors, "careersUrl", request.CareersUrl);
        Text.ValidateUrl(errors, "linkedIn", request.LinkedIn);
        if (Text.Clean(request.Email) is { } email && !email.Contains('@'))
            errors["email"] = ["כתובת מייל לא תקינה"];
    }
}
