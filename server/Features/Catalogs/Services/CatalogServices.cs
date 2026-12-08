using Server.Common;
using Server.Features.Catalogs.Contracts;
using Server.Features.Catalogs.Data;
using Server.Features.Catalogs.Entities;

namespace Server.Features.Catalogs.Services;

public class CompanyService(ICatalogRepository<Company> repository, TimeProvider time)
    : CatalogService<Company, CompanyRequest>(repository, time)
{
    protected override string ItemLabel => "חברה";
    protected override int MaxNameLength => Company.MaxNameLength;

    protected override string? NameOf(CompanyRequest request) => request.Name;

    protected override Company Create(Guid id, DateTimeOffset now) =>
        new()
        {
            Id = id,
            Name = "",
            CreatedAt = now,
        };

    protected override Company Apply(Company item, CompanyRequest request, DateTimeOffset now) =>
        item with
        {
            Name = request.Name!.Trim(),
            Website = Text.Clean(request.Website),
            CareersUrl = Text.Clean(request.CareersUrl),
            LinkedIn = Text.Clean(request.LinkedIn),
            Industry = Text.Clean(request.Industry),
            Notes = Text.Clean(request.Notes),
            UpdatedAt = now,
        };

    protected override void Validate(CompanyRequest request, Dictionary<string, string[]> errors)
    {
        Text.ValidateUrl(errors, "website", request.Website);
        Text.ValidateUrl(errors, "careersUrl", request.CareersUrl);
        Text.ValidateUrl(errors, "linkedIn", request.LinkedIn);
    }
}

public class AgencyService(ICatalogRepository<Agency> repository, TimeProvider time)
    : CatalogService<Agency, AgencyRequest>(repository, time)
{
    protected override string ItemLabel => "חברת השמה";
    protected override int MaxNameLength => Agency.MaxNameLength;

    protected override string? NameOf(AgencyRequest request) => request.Name;

    protected override Agency Create(Guid id, DateTimeOffset now) =>
        new()
        {
            Id = id,
            Name = "",
            CreatedAt = now,
        };

    protected override Agency Apply(Agency item, AgencyRequest request, DateTimeOffset now) =>
        item with
        {
            Name = request.Name!.Trim(),
            Website = Text.Clean(request.Website),
            LinkedIn = Text.Clean(request.LinkedIn),
            Phone = Text.Clean(request.Phone),
            Email = Text.Clean(request.Email),
            Notes = Text.Clean(request.Notes),
            UpdatedAt = now,
        };

    protected override void Validate(AgencyRequest request, Dictionary<string, string[]> errors)
    {
        Text.ValidateUrl(errors, "website", request.Website);
        Text.ValidateUrl(errors, "linkedIn", request.LinkedIn);
        if (Text.Clean(request.Email) is { } email && !email.Contains('@'))
            errors["email"] = ["כתובת מייל לא תקינה"];
    }
}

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
