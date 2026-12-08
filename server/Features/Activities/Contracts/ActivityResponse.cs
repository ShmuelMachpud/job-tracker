using Server.Features.Activities.Entities;
using Server.Features.Applications.Entities;
using Server.Features.People.Entities;

namespace Server.Features.Activities.Contracts;

/// <summary>הפעולה שנשמרה, ומה שהשתנה בגללה.</summary>
public record ActivityResponse(Activity Activity, ActivityChanges Changes);

/// <summary>
/// People: האנשים שהשתנו ("קשר אחרון", פעולה הבאה). בעדכון שמחליף אדם, שניהם.
/// Application: המשרה, אם הסטטוס שלה התעדכן ל"הוגש". אחרת null.
/// </summary>
public record ActivityChanges(IReadOnlyList<Person> People, JobApplication? Application);
