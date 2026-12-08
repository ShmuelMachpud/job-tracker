using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Server.Features.Organizations.Entities;

namespace Server.Features.Organizations.Data;

public class OrganizationConfiguration : IEntityTypeConfiguration<Organization>
{
    public void Configure(EntityTypeBuilder<Organization> builder)
    {
        builder.ToTable("Organizations");
        builder.HasKey(o => o.Id);
        builder.Property(o => o.Name).IsRequired().HasMaxLength(Organization.MaxNameLength);
        builder.HasIndex(o => o.Name).IsUnique();

        // נשמר כטקסט ("Agency") ולא כמספר, כמו שאר הרשימות הקבועות
        builder.Property(o => o.Type).HasConversion<string>().HasMaxLength(20);
    }
}
