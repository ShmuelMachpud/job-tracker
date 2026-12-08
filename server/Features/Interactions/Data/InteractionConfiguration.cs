using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Server.Features.Applications.Entities;
using Server.Features.Interactions.Entities;
using Server.Features.People.Entities;

namespace Server.Features.Interactions.Data;

public class InteractionConfiguration : IEntityTypeConfiguration<Interaction>
{
    public void Configure(EntityTypeBuilder<Interaction> builder)
    {
        builder.ToTable("Interactions");
        builder.HasKey(i => i.Id);

        builder.Property(i => i.Summary).IsRequired().HasMaxLength(Interaction.MaxSummaryLength);
        builder.Property(i => i.Channel).HasConversion<string>().HasMaxLength(20);
        builder.Property(i => i.Direction).HasConversion<string>().HasMaxLength(20);

        // בלי המגייס אין ליומן משמעות: מחיקת מגייס מוחקת גם את היומן שלו
        builder
            .HasOne<Person>()
            .WithMany()
            .HasForeignKey(i => i.PersonId)
            .OnDelete(DeleteBehavior.Cascade);

        // מחיקת משרה משאירה את הרשומה ביומן, רק בלי הקישור למשרה
        builder
            .HasOne<JobApplication>()
            .WithMany()
            .HasForeignKey(i => i.ApplicationId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
