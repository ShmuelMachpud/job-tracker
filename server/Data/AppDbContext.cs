using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Server.Features.Activities.Entities;
using Server.Features.Applications.Entities;
using Server.Features.Catalogs.Entities;
using Server.Features.Goals.Entities;
using Server.Features.OAuth.Entities;
using Server.Features.Organizations.Entities;
using Server.Features.People.Entities;

namespace Server.Data;

/// <summary>
/// IDataProtectionKeyContext: המסד שומר גם את מפתחות ההצפנה של עוגיית ההתחברות (ראו DatabaseSetup).
/// </summary>
public class AppDbContext : DbContext, IDataProtectionKeyContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options) { }

    public DbSet<JobApplication> Applications => Set<JobApplication>();

    public DbSet<Person> People => Set<Person>();

    public DbSet<Activity> Activities => Set<Activity>();

    public DbSet<Goal> Goals => Set<Goal>();

    public DbSet<Organization> Organizations => Set<Organization>();

    public DbSet<Platform> Platforms => Set<Platform>();

    public DbSet<JobPerson> JobPeople => Set<JobPerson>();

    public DbSet<AgentGrant> AgentGrants => Set<AgentGrant>();

    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void OnModelCreating(ModelBuilder modelBuilder) =>
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
}
