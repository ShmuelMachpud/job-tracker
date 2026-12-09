using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Server.Features.Activities.Entities;
using Server.Features.Applications.Entities;
using Server.Features.Organizations.Entities;
using Server.Features.People.Entities;

namespace Server.Features.Activities.Data;

public class ActivityConfiguration : IEntityTypeConfiguration<Activity>
{
    public void Configure(EntityTypeBuilder<Activity> builder)
    {
        builder.ToTable("Activities");
        builder.HasKey(a => a.Id);

        builder.Property(a => a.Type).HasConversion<string>().HasMaxLength(30);
        builder.Property(a => a.Channel).HasConversion<string>().HasMaxLength(20);
        builder.Property(a => a.Summary).HasMaxLength(Activity.MaxSummaryLength);

        // הפעולה היא תיעוד של מה שקרה: מחיקת אדם, משרה או ארגון משאירה אותה, רק בלי הקישור
        builder
            .HasOne<Person>()
            .WithMany()
            .HasForeignKey(a => a.PersonId)
            .OnDelete(DeleteBehavior.SetNull);

        builder
            .HasOne<JobApplication>()
            .WithMany()
            .HasForeignKey(a => a.ApplicationId)
            .OnDelete(DeleteBehavior.SetNull);

        builder
            .HasOne<Organization>()
            .WithMany()
            .HasForeignKey(a => a.OrganizationId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
