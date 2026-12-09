using Server.Features.Activities.Entities;
using Server.Features.Goals.Entities;

namespace Server.Features.Goals.Contracts;

/// <summary>יעד אחד בשמירה של כרטיס היעדים. השמירה שולחת את כל הרשימה, לפי הסדר.</summary>
public record GoalRequest(ActivityType? ActivityType, int? Target, GoalPeriod? Period);
