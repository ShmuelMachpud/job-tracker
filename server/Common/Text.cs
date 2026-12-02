namespace Server.Common;

/// <summary>ניקוי ובדיקה של טקסט שמגיע מהאתר.</summary>
public static class Text
{
    /// <summary>מחרוזת ריקה או רק רווחים נשמרת כ־null, ומסירים רווחים מהקצוות.</summary>
    public static string? Clean(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    /// <summary>האתר מציג קישורים כלחיצים, ולכן רק http ו־https.</summary>
    public static bool IsWebUrl(string value) =>
        Uri.TryCreate(value, UriKind.Absolute, out var url)
        && (url.Scheme == Uri.UriSchemeHttps || url.Scheme == Uri.UriSchemeHttp);

    /// <summary>בודק שדה קישור אופציונלי, ומוסיף שגיאה אם הוא לא תקין.</summary>
    public static void ValidateUrl(Dictionary<string, string[]> errors, string field, string? value)
    {
        if (Clean(value) is { } url && !IsWebUrl(url))
            errors[field] = ["קישור לא תקין. צריך כתובת מלאה שמתחילה ב־https://"];
    }

    /// <summary>בודק שדה שם חובה עם אורך מרבי.</summary>
    public static void ValidateName(
        Dictionary<string, string[]> errors,
        string field,
        string? value,
        int maxLength,
        string label = "שם"
    )
    {
        if (string.IsNullOrWhiteSpace(value))
            errors[field] = [$"חובה למלא {label}"];
        else if (value.Trim().Length > maxLength)
            errors[field] = [$"השדה {label} ארוך מדי, עד {maxLength} תווים"];
    }
}
