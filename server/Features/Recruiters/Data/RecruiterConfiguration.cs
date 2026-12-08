using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Server.Features.Organizations.Entities;
using Server.Features.Recruiters.Entities;

namespace Server.Features.Recruiters.Data;

public class RecruiterConfiguration : IEntityTypeConfiguration<Recruiter>
{
    public void Configure(EntityTypeBuilder<Recruiter> builder)
    {
        builder.ToTable("Recruiters");
        builder.HasKey(r => r.Id);

        builder.Property(r => r.Name).IsRequired().HasMaxLength(Recruiter.MaxNameLength);

        // נשמר כטקסט ("Agency") ולא כמספר, כמו הסטטוס של משרה
        builder.Property(r => r.Kind).HasConversion<string>().HasMaxLength(20);

        // מחיקת ארגון משאירה את איש הקשר, בלי הקישור
        builder
            .HasOne<Organization>()
            .WithMany()
            .HasForeignKey(r => r.AgencyId)
            .OnDelete(DeleteBehavior.SetNull);
        builder
            .HasOne<Organization>()
            .WithMany()
            .HasForeignKey(r => r.CompanyId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
