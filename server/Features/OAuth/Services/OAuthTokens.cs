using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;

namespace Server.Features.OAuth.Services;

/// <summary>
/// יוצר וקורא את המחרוזות שהסוכן מקבל: מזהה הסוכן, קוד ההרשאה, אישור מדף ההסכמה וטוקן הגישה.
/// כל מחרוזת היא תוכן מוצפן וחתום (Data Protection, אותם מפתחות של עוגיית האתר, שנשמרים במסד),
/// ולכן אין צורך לשמור אותן במסד: אי אפשר לזייף אותן, ולכל אחת תוקף משלה.
/// רק טוקן הרענון נשמר (כ־hash) בטבלה AgentGrants, כדי שאפשר יהיה להחליף ולבטל אותו.
/// </summary>
public class OAuthTokens(IDataProtectionProvider provider, TimeProvider time)
{
    public static readonly TimeSpan AccessTokenLifetime = TimeSpan.FromHours(1);
    public static readonly TimeSpan RefreshTokenLifetime = TimeSpan.FromDays(30);
    private static readonly TimeSpan CodeLifetime = TimeSpan.FromMinutes(5);
    private static readonly TimeSpan ConsentLifetime = TimeSpan.FromMinutes(10);

    /// <summary>הסוכן כפי שנרשם. נשמר בתוך מזהה הסוכן עצמו.</summary>
    public record Client(string Name, IReadOnlyList<string> RedirectUris);

    /// <summary>בקשת התחברות שאושרה בדף ההסכמה, או שמחכה לאישור.</summary>
    public record Authorization(
        string ClientId,
        string ClientName,
        string RedirectUri,
        string CodeChallenge,
        string? State
    );

    // לכל סוג מחרוזת מטרה (purpose) נפרדת: קוד הרשאה לא יתקבל כטוקן גישה, וכן הלאה
    private readonly IDataProtector _clients = provider.CreateProtector("OAuth.Client");
    private readonly ITimeLimitedDataProtector _consents = provider
        .CreateProtector("OAuth.Consent")
        .ToTimeLimitedDataProtector();
    private readonly ITimeLimitedDataProtector _codes = provider
        .CreateProtector("OAuth.Code")
        .ToTimeLimitedDataProtector();
    private readonly ITimeLimitedDataProtector _accessTokens = provider
        .CreateProtector("OAuth.AccessToken")
        .ToTimeLimitedDataProtector();

    public string CreateClientId(Client client) => _clients.Protect(Serialize(client));

    public Client? ReadClientId(string? clientId) => Read<Client>(_clients, clientId);

    public string CreateConsentTicket(Authorization authorization) =>
        _consents.Protect(Serialize(authorization), Expiration(ConsentLifetime));

    public Authorization? ReadConsentTicket(string? ticket) =>
        Read<Authorization>(_consents, ticket);

    public string CreateCode(Authorization authorization) =>
        _codes.Protect(Serialize(authorization), Expiration(CodeLifetime));

    public Authorization? ReadCode(string? code) => Read<Authorization>(_codes, code);

    public string CreateAccessToken(Guid grantId) =>
        _accessTokens.Protect(grantId.ToString(), Expiration(AccessTokenLifetime));

    public Guid? ReadAccessToken(string? token)
    {
        var value = Unprotect(_accessTokens, token);
        return Guid.TryParse(value, out var grantId) ? grantId : null;
    }

    /// <summary>טוקן רענון: מזהה החיבור, נקודה, וסוד אקראי. במסד נשמר רק ה־hash של כולו.</summary>
    public static string CreateRefreshToken(Guid grantId) =>
        $"{grantId:N}.{Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))}";

    public static Guid? GrantIdOfRefreshToken(string? token) =>
        token?.Split('.', 2) is [var id, _] && Guid.TryParseExact(id, "N", out var grantId)
            ? grantId
            : null;

    public static string Hash(string token) =>
        Convert.ToBase64String(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    /// <summary>השוואה בזמן קבוע, כמו בטוקן הקבוע. ראו AgentTokenHandler.</summary>
    public static bool SameHash(string a, string b) =>
        CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(a),
            Encoding.UTF8.GetBytes(b)
        );

    /// <summary>
    /// PKCE (S256): הסוכן שלח hash של סוד בתחילת ההתחברות, ועכשיו שולח את הסוד עצמו.
    /// כך מי שגנב את הקוד בדרך לא יכול להחליף אותו בטוקן.
    /// </summary>
    public static bool MatchesChallenge(string? verifier, string challenge) =>
        verifier is { Length: > 0 }
        && SameHash(Base64Url(SHA256.HashData(Encoding.ASCII.GetBytes(verifier))), challenge);

    private DateTimeOffset Expiration(TimeSpan lifetime) => time.GetUtcNow() + lifetime;

    private static string Serialize<T>(T value) => JsonSerializer.Serialize(value);

    private static T? Read<T>(IDataProtector protector, string? value)
        where T : class =>
        Unprotect(protector, value) is { } json ? JsonSerializer.Deserialize<T>(json) : null;

    /// <summary>מחרוזת מזויפת, פגה או ריקה מחזירה null.</summary>
    private static string? Unprotect(IDataProtector protector, string? value)
    {
        if (string.IsNullOrEmpty(value))
            return null;

        try
        {
            return protector.Unprotect(value);
        }
        catch (CryptographicException)
        {
            return null;
        }
    }

    private static string Base64Url(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');
}
