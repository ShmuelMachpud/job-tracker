using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Server.Features.Catalogs.Entities;

namespace Server.Features.Catalogs.Data;

public class CompanyConfiguration : IEntityTypeConfiguration<Company>
{
    public void Configure(EntityTypeBuilder<Company> builder)
    {
        builder.ToTable("Companies");
        builder.HasKey(c => c.Id);
        builder.Property(c => c.Name).IsRequired().HasMaxLength(Company.MaxNameLength);
        builder.HasIndex(c => c.Name).IsUnique();
    }
}

public class AgencyConfiguration : IEntityTypeConfiguration<Agency>
{
    public void Configure(EntityTypeBuilder<Agency> builder)
    {
        builder.ToTable("Agencies");
        builder.HasKey(a => a.Id);
        builder.Property(a => a.Name).IsRequired().HasMaxLength(Agency.MaxNameLength);
        builder.HasIndex(a => a.Name).IsUnique();
    }
}

public class PlatformConfiguration : IEntityTypeConfiguration<Platform>
{
    public void Configure(EntityTypeBuilder<Platform> builder)
    {
        builder.ToTable("Platforms");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Name).IsRequired().HasMaxLength(Platform.MaxNameLength);
        builder.HasIndex(p => p.Name).IsUnique();

        // נשמר כטקסט ("LinkedIn") ולא כמספר, כמו שאר הרשימות הקבועות
        builder.Property(p => p.Template).HasConversion<string>().HasMaxLength(20);
    }
}
