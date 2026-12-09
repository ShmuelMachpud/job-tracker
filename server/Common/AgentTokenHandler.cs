using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;
using Server.Features.OAuth.Services;

namespace Server.Common;

/// <summary>
/// התחברות של סוכן AI (למשל Claude), עם טוקן בכותרת Authorization: Bearer. שני סוגי טוקן עוברים:
/// 1. טוקן קבוע מההגדרה Auth:AgentToken (בענן: משתנה הסביבה Auth__AgentToken), למשל ל־Claude Code.
///    בלי ההגדרה, הטוקן הקבוע כבוי.
/// 2. טוקן גישה שהונפק אחרי שאישרת סוכן בדף האישור (OAuth). ראו OAuthService.
/// הטוקן פותח רק את /mcp, ולא את שאר ה־API. ראו AuthSetup.
/// </summary>
public class AgentTokenHandler(
    IOptionsMonitor<AuthenticationSchemeOptions> options,
    ILoggerFactory logger,
    UrlEncoder encoder,
    IConfiguration configuration
) : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    public const string SchemeName = "AgentToken";
    public const string ConfigKey = "Auth:AgentToken";

    /// <summary>טוקן קצר קל לנחש. השרת לא עולה עם טוקן קצר מזה.</summary>
    public const int MinTokenLength = 32;

    private const string BearerPrefix = "Bearer ";

    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        var header = Request.Headers.Authorization.ToString();
        if (!header.StartsWith(BearerPrefix, StringComparison.OrdinalIgnoreCase))
            return AuthenticateResult.NoResult();

        var received = header[BearerPrefix.Length..].Trim();
        if (!await IsValidAsync(received))
            return AuthenticateResult.Fail("טוקן שגוי");

        var identity = new ClaimsIdentity([new Claim(ClaimTypes.Name, "agent")], SchemeName);
        var ticket = new AuthenticationTicket(new ClaimsPrincipal(identity), SchemeName);
        return AuthenticateResult.Success(ticket);
    }

    /// <summary>
    /// בלי הפניה לדף ההתחברות: סוכן מקבל 401, ואומרים לו איפה מתחברים (RFC 9728).
    /// מכאן Claude מוצא לבד את שרת ההרשאות, נרשם, ופותח לך את דף האישור.
    /// </summary>
    protected override Task HandleChallengeAsync(AuthenticationProperties properties)
    {
        Response.StatusCode = StatusCodes.Status401Unauthorized;
        Response.Headers.WWWAuthenticate =
            $"Bearer resource_metadata=\"{OAuthUrls.ResourceMetadata(Request)}\"";
        return Task.CompletedTask;
    }

    private async Task<bool> IsValidAsync(string received)
    {
        if (configuration[ConfigKey] is { Length: > 0 } expected && SameToken(received, expected))
            return true;

        // השירות תלוי במסד (Scoped), ולכן נלקח מהבקשה ולא מהבנאי
        var oauth = Context.RequestServices.GetRequiredService<OAuthService>();
        return await oauth.IsValidAccessTokenAsync(received);
    }

    /// <summary>
    /// השוואה בזמן קבוע: השוואה רגילה עוצרת בתו הראשון שונה,
    /// ואפשר למדוד את הזמן ולנחש את הטוקן תו אחרי תו. משווים את ה־hash, כדי שגם האורך לא יידלף.
    /// </summary>
    private static bool SameToken(string received, string expected) =>
        CryptographicOperations.FixedTimeEquals(
            SHA256.HashData(Encoding.UTF8.GetBytes(received)),
            SHA256.HashData(Encoding.UTF8.GetBytes(expected))
        );
}
