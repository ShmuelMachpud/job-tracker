using System.ComponentModel;
using ModelContextProtocol.Server;
using Server.Features.Activities.Contracts;
using Server.Features.Activities.Entities;
using Server.Features.Activities.Services;
using Server.Features.Mcp.Helpers;

namespace Server.Features.Mcp.Tools;

/// <summary>
/// רישום פעולות: שלחתי קו״ח, הודעה, בקשת חיבור, שיחה, ראיון...
/// עובר דרך IActivityService, ולכן "קשר אחרון" של האדם מתעדכן, ו"שלחתי קו״ח" על משרה שלא הוגשה מעביר אותה ל"הוגש".
/// </summary>
[McpServerToolType]
public class ActivityTools(IActivityService activities)
{
    [McpServerTool(Name = "log_activity", Destructive = false)]
    [Description(
        "Log something that happened: a CV sent, a message, a connection request, a call, an interview, an answer. "
            + "Link it to a person, a job and/or an organization (all optional; get ids from search). "
            + "Logging 'sentCv' on a job that was not submitted yet marks it as applied."
    )]
    public async Task<Activity> LogActivity(
        ActivityType type,
        [Description("When it happened (yyyy-MM-dd). Default: today.")] DateOnly? date = null,
        [Description("Time it happened (HH:mm), if known.")] TimeOnly? time = null,
        [Description("Where it happened.")] ActivityChannel? channel = null,
        [Description("A short summary. Required for type 'other'.")] string? summary = null,
        [Description("The person it was with.")] Guid? personId = null,
        [Description("The job it was about.")] Guid? jobId = null,
        [Description("The organization it was with.")] Guid? organizationId = null
    )
    {
        var request = new ActivityRequest(
            type,
            date,
            time,
            channel,
            summary,
            personId,
            jobId,
            organizationId,
            NextAction: null
        );
        var result = await activities.CreateAsync(request);
        return result.Unwrap("הפעולה לא נמצאה").Activity;
    }
}
