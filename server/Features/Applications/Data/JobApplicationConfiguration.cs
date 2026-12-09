using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Server.Common;
using Server.Features.Applications.Entities;
using Server.Features.Catalogs.Entities;
using Server.Features.Organizations.Entities;

namespace Server.Features.Applications.Data;

public class JobApplicationConfiguration : IEntityTypeConfiguration<JobApplication>
{
    private static readonly JsonSerializerOptions JsonOptions = CreateJsonOptions();

    public void Configure(EntityTypeBuilder<JobApplication> builder)
    {
        builder.ToTable("Applications");
        builder.HasKey(a => a.Id);

        builder.Ignore(a => a.EmployerName);
        builder.Property(a => a.Role).IsRequired().HasMaxLength(JobApplication.MaxNameLength);

        // מחיקת ארגון או פלטפורמה לא מוחקת משרות, רק מנתקת אותן.
        // החברה וחברת ההשמה הן שתיהן ארגונים
        builder
            .HasOne<Organization>()
            .WithMany()
            .HasForeignKey(a => a.EmployerId)
            .OnDelete(DeleteBehavior.SetNull);
        builder
            .HasOne<Organization>()
            .WithMany()
            .HasForeignKey(a => a.AgencyId)
            .OnDelete(DeleteBehavior.SetNull);
        builder
            .HasOne<Platform>()
            .WithMany()
            .HasForeignKey(a => a.PlatformId)
            .OnDelete(DeleteBehavior.SetNull);

        // הקישורים לאנשים נמחקים יחד עם המשרה. האנשים עצמם נשארים
        builder
            .HasMany(a => a.People)
            .WithOne()
            .HasForeignKey(c => c.ApplicationId)
            .OnDelete(DeleteBehavior.Cascade);

        // הסטטוס נשמר כטקסט ("Interview") ולא כמספר, כדי שהוספת סטטוס לא תשבש נתונים קיימים
        builder.Property(a => a.Status).HasConversion<string>().HasMaxLength(20);
        builder.Property(a => a.Publisher).HasConversion<string>().HasMaxLength(20);
        builder.Property(a => a.PostingKind).HasConversion<string>().HasMaxLength(20);
        builder.Property(a => a.ApplyMethod).HasConversion<string>().HasMaxLength(20);
        builder.Property(a => a.WorkMode).HasConversion<string>().HasMaxLength(20);

        // ההיסטוריה נשמרת כעמודת JSON אחת. היא תמיד נקראת ונשמרת יחד עם המשרה
        builder
            .Property(a => a.History)
            .HasConversion(
                history => JsonSerializer.Serialize(history, JsonOptions),
                json =>
                    (IReadOnlyList<StatusChange>)(
                        JsonSerializer.Deserialize<List<StatusChange>>(json, JsonOptions)
                        ?? new List<StatusChange>()
                    )
            )
            .Metadata.SetValueComparer(HistoryComparer);
    }

    // EF צריך לדעת להשוות בין שתי היסטוריות, כדי לזהות שינוי
    private static readonly ValueComparer<IReadOnlyList<StatusChange>> HistoryComparer = new(
        (a, b) => a!.SequenceEqual(b!),
        list => list.Aggregate(0, (hash, change) => HashCode.Combine(hash, change.GetHashCode())),
        list => list.ToList()
    );

    private static JsonSerializerOptions CreateJsonOptions()
    {
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        JsonSettings.Apply(options);
        return options;
    }
}
