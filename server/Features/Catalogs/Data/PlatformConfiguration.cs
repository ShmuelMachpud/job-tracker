using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Server.Features.Catalogs.Entities;

namespace Server.Features.Catalogs.Data;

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
