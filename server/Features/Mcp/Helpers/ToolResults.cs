using ModelContextProtocol;
using Server.Common;

namespace Server.Features.Mcp.Helpers;

public static class ToolResults
{
    /// <summary>
    /// מתרגם את תוצאת השירות לתשובה של כלי, כמו ש־ResultHttpExtensions עושה ל־HTTP.
    /// הצלחה מחזירה את הערך. כישלון זורק McpException, והסוכן מקבל את ההודעה כשגיאה שהוא יכול לתקן.
    /// </summary>
    public static T Unwrap<T>(this Result<T> result, string notFoundMessage) =>
        result.Status switch
        {
            ResultStatus.Success => result.Value!,
            ResultStatus.NotFound => throw new McpException(notFoundMessage),
            ResultStatus.Invalid => throw new McpException(Describe(result.Errors)),
            _ => throw new McpException("שגיאה לא צפויה"),
        };

    public static T OrNotFound<T>(this T? value, string notFoundMessage)
        where T : class => value ?? throw new McpException(notFoundMessage);

    /// <summary>כל השגיאות בשורה אחת, עם שם השדה, כדי שהסוכן ידע מה לתקן.</summary>
    private static string Describe(IReadOnlyDictionary<string, string[]> errors) =>
        "הנתונים לא תקינים. "
        + string.Join("; ", errors.Select(e => $"{e.Key}: {string.Join(", ", e.Value)}"));
}
