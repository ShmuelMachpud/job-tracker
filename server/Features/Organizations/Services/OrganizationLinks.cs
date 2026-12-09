using Server.Common;
using Server.Features.Catalogs.Data;
using Server.Features.Organizations.Entities;

namespace Server.Features.Organizations.Services;

/// <summary>
/// קישור של משרה לחברה ולחברת השמה, ושל אדם לארגון שבו הוא עובד. כולם ארגונים, מאותה רשימה.
/// האתר שולח מזהה של ארגון קיים, או שם: שם שכבר קיים ברשימה מקשר אליו (מכל סוג),
/// ושם חדש נוסף לרשימה עם הסוג שמתאים לשדה.
/// כך "בחירה מהרשימה עם הוספה מהירה" לא דורשת מהאתר שתי בקשות.
/// הבדיקה (Validate) נפרדת מהיצירה (Resolve), כדי שבקשה לא תקינה לא תשאיר אחריה ארגון חדש.
/// </summary>
public class OrganizationLinks
{
    private readonly ICatalogRepository<Organization> _organizations;
    private readonly TimeProvider _time;

    public OrganizationLinks(ICatalogRepository<Organization> organizations, TimeProvider time)
    {
        _organizations = organizations;
        _time = time;
    }

    public Task ValidateEmployerAsync(
        Dictionary<string, string[]> errors,
        Guid? id,
        string? name
    ) =>
        ValidateAsync(
            errors,
            "employerId",
            "החברה לא נמצאה. ייתכן שנמחקה",
            "השם של החברה",
            id,
            name
        );

    public Task ValidateAgencyAsync(Dictionary<string, string[]> errors, Guid? id, string? name) =>
        ValidateAsync(
            errors,
            "agencyId",
            "חברת ההשמה לא נמצאה. ייתכן שנמחקה",
            "השם של חברת ההשמה",
            id,
            name
        );

    public Task ValidateOrganizationAsync(
        Dictionary<string, string[]> errors,
        Guid? id,
        string? name
    ) =>
        ValidateAsync(
            errors,
            "organizationId",
            "הארגון לא נמצא. ייתכן שנמחק",
            "השם של הארגון",
            id,
            name
        );

    public Task<Guid?> ResolveEmployerAsync(Guid? id, string? name) =>
        ResolveAsync(id, name, OrganizationType.Employer);

    public Task<Guid?> ResolveAgencyAsync(Guid? id, string? name) =>
        ResolveAsync(id, name, OrganizationType.Agency);

    /// <summary>הארגון של אדם. שם חדש נוסף כחברה מעסיקה, ואפשר לשנות את הסוג אחר כך.</summary>
    public Task<Guid?> ResolveOrganizationAsync(Guid? id, string? name) =>
        ResolveAsync(id, name, OrganizationType.Employer);

    /// <summary>האם נבחר משהו: מזהה, או שם לא ריק.</summary>
    public static bool HasValue(Guid? id, string? name) =>
        id is not null || Text.Clean(name) is not null;

    private async Task ValidateAsync(
        Dictionary<string, string[]> errors,
        string field,
        string notFoundMessage,
        string nameLabel,
        Guid? id,
        string? name
    )
    {
        if (id is { } existingId)
        {
            if (!await _organizations.ExistsAsync(existingId))
                errors[field] = [notFoundMessage];
            return;
        }

        if (Text.Clean(name) is { } cleaned && cleaned.Length > Organization.MaxNameLength)
            errors[field] = [$"{nameLabel} ארוך מדי, עד {Organization.MaxNameLength} תווים"];
    }

    private async Task<Guid?> ResolveAsync(Guid? id, string? name, OrganizationType type)
    {
        if (id is not null)
            return id;

        if (Text.Clean(name) is not { } cleaned)
            return null;

        if (await _organizations.FindByNameAsync(cleaned) is { } existing)
            return existing.Id;

        var now = _time.GetUtcNow();
        var organization = new Organization
        {
            Id = Guid.NewGuid(),
            Name = cleaned,
            Type = type,
            CreatedAt = now,
            UpdatedAt = now,
        };
        await _organizations.AddAsync(organization);
        return organization.Id;
    }
}
