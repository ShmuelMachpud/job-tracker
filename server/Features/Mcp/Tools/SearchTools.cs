using System.ComponentModel;
using ModelContextProtocol.Server;
using Server.Features.Applications.Entities;
using Server.Features.Applications.Services;
using Server.Features.Catalogs.Entities;
using Server.Features.Catalogs.Services;
using Server.Features.Mcp.Contracts;
using Server.Features.Organizations.Services;
using Server.Features.People.Services;

namespace Server.Features.Mcp.Tools;

/// <summary>כלים לקריאה בלבד: חיפוש ורשימות. דרכם הסוכן מוצא מזהים לפני שהוא מעדכן.</summary>
[McpServerToolType]
public class SearchTools(
    IApplicationService jobs,
    IPersonService people,
    OrganizationService organizations,
    PlatformService platforms
)
{
    private const int MaxHits = 30;

    [McpServerTool(Name = "search", ReadOnly = true)]
    [Description(
        "Search jobs, people and organizations by text (name, company, role, email, LinkedIn). "
            + "Always search before adding, to avoid duplicates, and to get the ids that other tools need."
    )]
    public async Task<IReadOnlyList<SearchHit>> Search(
        [Description("Text to look for. Case-insensitive, matches part of a word.")] string query
    )
    {
        var text = query.Trim();
        var allOrganizations = await organizations.GetAllAsync();
        var organizationNames = allOrganizations.ToDictionary(o => o.Id, o => o.Name);

        var jobHits = (await jobs.GetAllAsync())
            .Where(j => Matches(text, j.Role, j.EmployerName, j.Url))
            .Select(j => new SearchHit(
                "job",
                j.Id,
                $"{j.Role} · {j.EmployerName ?? "חברה לא ידועה"}",
                $"{j.Status}, {j.AppliedAt:yyyy-MM-dd}"
            ));

        var personHits = (await people.GetAllAsync())
            .Select(p => (Person: p, Organization: NameOf(organizationNames, p.OrganizationId)))
            .Where(x =>
                Matches(text, x.Person.Name, x.Person.Email, x.Person.LinkedIn, x.Organization)
            )
            .Select(x => new SearchHit(
                "person",
                x.Person.Id,
                x.Person.Name,
                string.Join(", ", new[] { x.Person.Title, x.Organization }.OfType<string>())
            ));

        var organizationHits = allOrganizations
            .Where(o => Matches(text, o.Name, o.Website, o.LinkedIn))
            .Select(o => new SearchHit("organization", o.Id, o.Name, o.Type.ToString()));

        return [.. personHits.Concat(organizationHits).Concat(jobHits).Take(MaxHits)];
    }

    [McpServerTool(Name = "list_jobs", ReadOnly = true)]
    [Description("List jobs, newest first. Optionally only jobs in one status.")]
    public async Task<IReadOnlyList<JobSummary>> ListJobs(
        [Description("Only jobs in this status.")] ApplicationStatus? status = null,
        [Description("How many jobs to return. Default 50.")] int limit = 50
    ) =>
        [
            .. (await jobs.GetAllAsync())
                .Where(j => status is null || j.Status == status)
                .OrderByDescending(j => j.AppliedAt)
                .ThenByDescending(j => j.CreatedAt)
                .Take(Math.Clamp(limit, 1, 200))
                .Select(JobSummary.From),
        ];

    [McpServerTool(Name = "list_platforms", ReadOnly = true)]
    [Description(
        "List the platforms where jobs are found (LinkedIn, job boards, groups). Use the name in add_job."
    )]
    public async Task<IReadOnlyList<Platform>> ListPlatforms() =>
        [.. (await platforms.GetAllAsync()).Where(p => p.IsActive)];

    private static bool Matches(string text, params string?[] values) =>
        values.Any(v => v?.Contains(text, StringComparison.OrdinalIgnoreCase) == true);

    private static string? NameOf(Dictionary<Guid, string> names, Guid? id) =>
        id is { } value ? names.GetValueOrDefault(value) : null;
}
