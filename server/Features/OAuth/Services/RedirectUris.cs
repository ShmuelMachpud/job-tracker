namespace Server.Features.OAuth.Services;

/// <summary>
/// לאן מותר להחזיר את קוד ההרשאה. בלי הבדיקה, מישהו היה יכול לרשום סוכן עם כתובת שלו,
/// לשלוח לך קישור, ולקבל קוד אחרי שתאשר.
/// מותר: אפליקציית Claude (אתר, דסקטופ, מובייל), ו־localhost בכל פורט (Claude Code וכלים במחשב שלך).
/// </summary>
public static class RedirectUris
{
    private static readonly string[] ClaudeCallbacks =
    [
        "https://claude.ai/api/mcp/auth_callback",
        "https://claude.com/api/mcp/auth_callback",
    ];

    public static bool IsAllowed(string? redirectUri)
    {
        if (!Uri.TryCreate(redirectUri, UriKind.Absolute, out var uri))
            return false;

        if (ClaudeCallbacks.Contains(redirectUri, StringComparer.Ordinal))
            return true;

        return uri.Scheme == Uri.UriSchemeHttp && uri.IsLoopback;
    }
}
