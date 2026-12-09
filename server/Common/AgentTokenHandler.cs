using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;

namespace Server.Common;

/// <summary>
/// התחברות של סוכן AI (למשל Claude) עם טוקן קבוע, בכותרת Authorization: Bearer.
/// הטוקן נשמר בהגדרה Auth:AgentToken (בענן: משתנה הסביבה Auth__AgentToken).
/// בלי ההגדרה אף טוקן לא עובר, כלומר הגישה לסוכן כבויה.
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

    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (configuration[ConfigKey] is not { Length: > 0 } expected)
            return Task.FromResult(AuthenticateResult.NoResult());

        var header = Request.Headers.Authorization.ToString();
        if (!header.StartsWith(BearerPrefix, StringComparison.OrdinalIgnoreCase))
            return Task.FromResult(AuthenticateResult.NoResult());

        var received = header[BearerPrefix.Length..].Trim();
        if (!SameToken(received, expected))
            return Task.FromResult(AuthenticateResult.Fail("טוקן שגוי"));

        var identity = new ClaimsIdentity([new Claim(ClaimTypes.Name, "agent")], SchemeName);
        var ticket = new AuthenticationTicket(new ClaimsPrincipal(identity), SchemeName);
        return Task.FromResult(AuthenticateResult.Success(ticket));
    }

    /// <summary>בלי הפניה לדף ההתחברות: סוכן מקבל 401, ואומרים לו שמצפים לטוקן.</summary>
    protected override Task HandleChallengeAsync(AuthenticationProperties properties)
    {
        Response.StatusCode = StatusCodes.Status401Unauthorized;
        Response.Headers.WWWAuthenticate = "Bearer";
        return Task.CompletedTask;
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
