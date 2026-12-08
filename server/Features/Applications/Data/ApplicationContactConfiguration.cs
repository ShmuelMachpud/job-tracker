using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Server.Features.Applications.Entities;
using Server.Features.People.Entities;

namespace Server.Features.Applications.Data;

public class ApplicationContactConfiguration : IEntityTypeConfiguration<ApplicationContact>
{
    public void Configure(EntityTypeBuilder<ApplicationContact> builder)
    {
        builder.ToTable("ApplicationContacts");
        builder.HasKey(c => new { c.ApplicationId, c.PersonId });

        // מחיקת איש קשר מנתקת אותו מהמשרות שלו, ולא מוחקת אותן
        builder
            .HasOne<Person>()
            .WithMany()
            .HasForeignKey(c => c.PersonId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
