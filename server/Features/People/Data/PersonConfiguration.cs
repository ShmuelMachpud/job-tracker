using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Server.Features.Organizations.Entities;
using Server.Features.People.Entities;

namespace Server.Features.People.Data;

public class PersonConfiguration : IEntityTypeConfiguration<Person>
{
    public void Configure(EntityTypeBuilder<Person> builder)
    {
        builder.ToTable("People");
        builder.HasKey(r => r.Id);

        builder.Property(r => r.Name).IsRequired().HasMaxLength(Person.MaxNameLength);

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
