using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Server.Features.OAuth.Entities;

namespace Server.Features.OAuth.Data;

public class AgentGrantConfiguration : IEntityTypeConfiguration<AgentGrant>
{
    public void Configure(EntityTypeBuilder<AgentGrant> builder)
    {
        builder.ToTable("AgentGrants");
        builder.HasKey(g => g.Id);

        builder.Property(g => g.ClientName).HasMaxLength(AgentGrant.MaxClientNameLength);

        // SHA-256 ב־Base64: תמיד 44 תווים
        builder.Property(g => g.RefreshTokenHash).HasMaxLength(44);
    }
}
