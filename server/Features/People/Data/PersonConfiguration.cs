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

        // נשמר כטקסט ("Employee") ולא כמספר, כמו הסטטוס של משרה
        builder.Property(r => r.Affiliation).HasConversion<string>().HasMaxLength(20);

        // מחיקת ארגון משאירה את האדם, בלי הקישור
        builder
            .HasOne<Organization>()
            .WithMany()
            .HasForeignKey(r => r.OrganizationId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
