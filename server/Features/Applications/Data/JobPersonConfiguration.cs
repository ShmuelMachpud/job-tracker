using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Server.Features.Applications.Entities;
using Server.Features.People.Entities;

namespace Server.Features.Applications.Data;

public class JobPersonConfiguration : IEntityTypeConfiguration<JobPerson>
{
    public void Configure(EntityTypeBuilder<JobPerson> builder)
    {
        builder.ToTable("JobPeople");
        builder.HasKey(p => new { p.ApplicationId, p.PersonId });

        // נשמר כטקסט ("Recruiter") ולא כמספר, כמו הסטטוס של משרה
        builder.Property(p => p.Role).HasConversion<string>().HasMaxLength(20);

        // מחיקת אדם מנתקת אותו מהמשרות שלו, ולא מוחקת אותן
        builder
            .HasOne<Person>()
            .WithMany()
            .HasForeignKey(p => p.PersonId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
