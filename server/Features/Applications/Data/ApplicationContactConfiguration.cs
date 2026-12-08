using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Server.Features.Applications.Entities;
using Server.Features.Recruiters.Entities;

namespace Server.Features.Applications.Data;

public class ApplicationContactConfiguration : IEntityTypeConfiguration<ApplicationContact>
{
    public void Configure(EntityTypeBuilder<ApplicationContact> builder)
    {
        builder.ToTable("ApplicationContacts");
        builder.HasKey(c => new { c.ApplicationId, c.RecruiterId });

        // מחיקת איש קשר מנתקת אותו מהמשרות שלו, ולא מוחקת אותן
        builder
            .HasOne<Recruiter>()
            .WithMany()
            .HasForeignKey(c => c.RecruiterId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
