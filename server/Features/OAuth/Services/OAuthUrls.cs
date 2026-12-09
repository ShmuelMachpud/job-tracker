namespace Server.Features.OAuth.Services;

/// <summary>
/// הכתובות המלאות של השרת, מתוך הבקשה הנוכחית.
/// ב־Render הבקשה מגיעה כ־HTTP, ו־ASPNETCORE_FORWARDEDHEADERS_ENABLED מחזיר את https המקורי.
/// </summary>
public static class OAuthUrls
{
    public const string McpPath = "/mcp";
    public const string ResourceMetadataPath = "/.well-known/oauth-protected-resource";
    public const string AuthorizationServerMetadataPath = "/.well-known/oauth-authorization-server";
    public const string AuthorizePath = "/oauth/authorize";
    public const string TokenPath = "/oauth/token";
    public const string RegisterPath = "/oauth/register";

    /// <summary>כתובת האתר, בלי / בסוף. משמשת גם כמזהה של שרת ההרשאות (issuer).</summary>
    public static string Origin(HttpRequest request) => $"{request.Scheme}://{request.Host}";

    /// <summary>מה שהטוקנים מגינים עליו. התקן דורש שיהיה זהה בדיוק לכתובת של שרת ה־MCP.</summary>
    public static string Resource(HttpRequest request) => Origin(request) + McpPath;

    public static string ResourceMetadata(HttpRequest request) =>
        Origin(request) + ResourceMetadataPath;
}
