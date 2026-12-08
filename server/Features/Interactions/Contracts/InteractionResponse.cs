using Server.Features.Interactions.Entities;
using Server.Features.Recruiters.Entities;

namespace Server.Features.Interactions.Contracts;

/// <summary>הרשומה שנשמרה, והמגייס אחרי העדכון (קשר אחרון, פעולה הבאה).</summary>
public record InteractionResponse(Interaction Interaction, Recruiter Recruiter);
