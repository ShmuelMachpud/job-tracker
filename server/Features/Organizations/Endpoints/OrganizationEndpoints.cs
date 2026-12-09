using Server.Features.Catalogs.Endpoints;
using Server.Features.Organizations.Contracts;
using Server.Features.Organizations.Entities;
using Server.Features.Organizations.Services;

namespace Server.Features.Organizations.Endpoints;

public static class OrganizationEndpoints
{
    public static void MapOrganizationEndpoints(this IEndpointRouteBuilder app) =>
        app.MapCatalog<Organization, OrganizationRequest, OrganizationService>(
            "/api/organizations"
        );
}
