using Server.Common;
using Server.Features.Catalogs.Contracts;
using Server.Features.Catalogs.Entities;
using Server.Features.Catalogs.Services;

namespace Server.Features.Catalogs.Endpoints;

/// <summary>נתיבי ה־CRUD של הרשימות המנוהלות. אותה צורה לכולן.</summary>
public static class CatalogEndpoints
{
    public static void MapCatalogEndpoints(this IEndpointRouteBuilder app)
    {
        Map<Company, CompanyRequest, CompanyService>(app, "/api/companies");
        Map<Agency, AgencyRequest, AgencyService>(app, "/api/agencies");
        Map<Platform, PlatformRequest, PlatformService>(app, "/api/platforms");
    }

    private static void Map<T, TRequest, TService>(IEndpointRouteBuilder app, string path)
        where T : class, ICatalogItem
        where TService : CatalogService<T, TRequest>
    {
        var group = app.MapGroup(path);

        group.MapGet("/", async (TService service) => Results.Ok(await service.GetAllAsync()));

        group.MapGet("/{id:guid}", async (Guid id, TService service) =>
            await service.GetByIdAsync(id) is { } item ? Results.Ok(item) : Results.NotFound()
        );

        group.MapPost("/", async (TRequest request, TService service) =>
            (await service.CreateAsync(request)).ToHttpResult(created =>
                Results.Created($"{path}/{created.Id}", created)
            )
        );

        group.MapPut("/{id:guid}", async (Guid id, TRequest request, TService service) =>
            (await service.UpdateAsync(id, request)).ToHttpResult(Results.Ok)
        );

        group.MapDelete("/{id:guid}", async (Guid id, TService service) =>
            await service.DeleteAsync(id) ? Results.NoContent() : Results.NotFound()
        );
    }
}
