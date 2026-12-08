using Server.Features.Interactions.Entities;
using Server.Features.People.Entities;

namespace Server.Features.Interactions.Contracts;

/// <summary>הרשומה שנשמרה, והמגייס אחרי העדכון (קשר אחרון, פעולה הבאה).</summary>
public record InteractionResponse(Interaction Interaction, Person Person);
