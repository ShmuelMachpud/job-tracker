using Server.Features.People.Entities;

namespace Server.Features.DataCompletion.Contracts;

/// <summary>
/// השלמת השיוך של אדם: איפה הוא נמצא, ולעובד בארגון גם הארגון.
/// ארגון: מזהה של ארגון קיים, או שם (קיים או חדש). ריק = ארגון לא ידוע.
/// </summary>
public record PersonFixRequest(
    PersonAffiliation? Affiliation,
    Guid? OrganizationId,
    string? OrganizationName
);
