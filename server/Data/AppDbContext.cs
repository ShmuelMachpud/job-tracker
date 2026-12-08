using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Server.Features.Applications.Entities;
using Server.Features.Catalogs.Entities;
using Server.Features.Interactions.Entities;
using Server.Features.Organizations.Entities;
using Server.Features.Recruiters.Entities;

namespace Server.Data;

/// <summary>
/// IDataProtectionKeyContext: המסד שומר גם את מפתחות ההצפנה של עוגיית ההתחברות (ראו DatabaseSetup).
/// </summary>
public class AppDbContext : DbContext, IDataProtectionKeyContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options) { }

    public DbSet<JobApplication> Applications => Set<JobApplication>();

    public DbSet<Recruiter> Recruiters => Set<Recruiter>();

    public DbSet<Interaction> Interactions => Set<Interaction>();

    public DbSet<Organization> Organizations => Set<Organization>();

    public DbSet<Platform> Platforms => Set<Platform>();

    public DbSet<ApplicationContact> ApplicationContacts => Set<ApplicationContact>();

    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void OnModelCreating(ModelBuilder modelBuilder) =>
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
}
