using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Server.Features.Goals.Entities;

namespace Server.Features.Goals.Data;

public class GoalConfiguration : IEntityTypeConfiguration<Goal>
{
    public void Configure(EntityTypeBuilder<Goal> builder)
    {
        builder.ToTable("Goals");
        builder.HasKey(g => g.Id);

        // נשמרים כטקסט ("SentCv", "Weekly") ולא כמספר, כמו שאר הרשימות הקבועות
        builder.Property(g => g.ActivityType).HasConversion<string>().HasMaxLength(30);
        builder.Property(g => g.Period).HasConversion<string>().HasMaxLength(10);
    }
}
