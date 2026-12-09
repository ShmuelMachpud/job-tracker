using Microsoft.AspNetCore.WebUtilities;
using Server.Common;
using Server.Features.OAuth.Contracts;
using Server.Features.OAuth.Data;
using Server.Features.OAuth.Entities;

namespace Server.Features.OAuth.Services;

/// <summary>
/// שרת ההרשאות (OAuth 2.1) של הסוכן. הסדר שבו הדברים קורים:
/// 1. הסוכן נרשם (Register) ומקבל מזהה.
/// 2. הוא שולח אותך לדף האישור. אם אתה לא מחובר, האתר שולח אותך קודם ל־Google, כמו תמיד.
///    PrepareConsent בודק את הבקשה, ו־Approve מחזיר את הכתובת שאליה חוזרים עם קוד.
/// 3. הסוכן מחליף את הקוד בטוקנים (ExchangeCodeAsync), ונוצר חיבור בטבלה AgentGrants.
/// 4. כשטוקן הגישה פג, הסוכן מרענן (RefreshAsync), וטוקן הרענון מתחלף.
///
/// שגיאות חוזרות כ־Result.Invalid, והמפתח הוא קוד השגיאה של התקן (למשל invalid_grant). ראו OAuthEndpoints.
/// </summary>
public class OAuthService(OAuthTokens tokens, IAgentGrantRepository grants, TimeProvider time)
{
    public const string InvalidRequest = "invalid_request";
    public const string InvalidClient = "invalid_client";
    public const string InvalidGrant = "invalid_grant";
    public const string InvalidRedirectUri = "invalid_redirect_uri";
    public const string UnsupportedGrantType = "unsupported_grant_type";

    private const string DefaultClientName = "סוכן AI";

    public Result<ClientRegistrationResponse> Register(ClientRegistrationRequest request)
    {
        var redirectUris = request.RedirectUris ?? [];
        if (redirectUris.Count == 0 || !redirectUris.All(RedirectUris.IsAllowed))
        {
            return Invalid<ClientRegistrationResponse>(
                InvalidRedirectUri,
                "מותר רק לחזור לאפליקציית Claude או ל־localhost"
            );
        }

        var name = Text.Clean(request.ClientName) is { } cleaned
            ? cleaned[..Math.Min(cleaned.Length, AgentGrant.MaxClientNameLength)]
            : DefaultClientName;

        var clientId = tokens.CreateClientId(new OAuthTokens.Client(name, redirectUris));

        return Result<ClientRegistrationResponse>.Success(
            new ClientRegistrationResponse(
                clientId,
                name,
                redirectUris,
                ["authorization_code", "refresh_token"],
                ["code"],
                "none",
                time.GetUtcNow().ToUnixTimeSeconds()
            )
        );
    }

    /// <summary>
    /// בודק את הבקשה לפני שמציגים את דף האישור.
    /// שגיאה כאן מוצגת לך בדף, ולא נשלחת ל־redirect_uri, כי עוד לא ידוע אם מותר לחזור אליו.
    /// </summary>
    public Result<ConsentDetails> PrepareConsent(AuthorizeRequest request)
    {
        if (tokens.ReadClientId(request.ClientId) is not { } client)
            return Invalid<ConsentDetails>(InvalidClient, "הסוכן לא רשום. נסה להתחבר מחדש מהסוכן");

        // בלי redirect_uri: אם לסוכן רשומה כתובת אחת בלבד, חוזרים אליה
        var redirectUri = request.RedirectUri
            ?? (client.RedirectUris.Count == 1 ? client.RedirectUris[0] : null);
        if (redirectUri is null || !client.RedirectUris.Contains(redirectUri))
            return Invalid<ConsentDetails>(InvalidRedirectUri, "כתובת החזרה לא רשומה לסוכן הזה");

        if (request.ResponseType != "code")
            return Invalid<ConsentDetails>(InvalidRequest, "response_type חייב להיות code");

        if (string.IsNullOrEmpty(request.CodeChallenge) || request.CodeChallengeMethod != "S256")
            return Invalid<ConsentDetails>(InvalidRequest, "חובה PKCE עם S256");

        var ticket = tokens.CreateConsentTicket(
            new OAuthTokens.Authorization(
                request.ClientId!,
                client.Name,
                redirectUri,
                request.CodeChallenge,
                request.State
            )
        );

        return Result<ConsentDetails>.Success(
            new ConsentDetails(client.Name, new Uri(redirectUri).Authority, ticket)
        );
    }

    /// <summary>אישרת בדף: מחזיר את הכתובת של הסוכן, עם קוד ההרשאה ו־state.</summary>
    public Result<string> Approve(string? ticket)
    {
        if (tokens.ReadConsentTicket(ticket) is not { } authorization)
            return Invalid<string>(InvalidRequest, "הבקשה פגה. נסה להתחבר מחדש מהסוכן");

        var code = tokens.CreateCode(authorization);
        var query = new Dictionary<string, string?>
        {
            ["code"] = code,
            ["state"] = authorization.State,
        };

        return Result<string>.Success(
            QueryHelpers.AddQueryString(
                authorization.RedirectUri,
                query.Where(p => p.Value is not null)
            )
        );
    }

    public async Task<Result<TokenResponse>> ExchangeCodeAsync(
        string? code,
        string? clientId,
        string? redirectUri,
        string? codeVerifier
    )
    {
        if (tokens.ReadCode(code) is not { } authorization)
            return Invalid<TokenResponse>(InvalidGrant, "הקוד לא תקין או פג");

        if (authorization.ClientId != clientId)
            return Invalid<TokenResponse>(InvalidGrant, "הקוד שייך לסוכן אחר");

        if (redirectUri is not null && authorization.RedirectUri != redirectUri)
            return Invalid<TokenResponse>(InvalidGrant, "כתובת החזרה שונה מזו שבבקשה");

        if (!OAuthTokens.MatchesChallenge(codeVerifier, authorization.CodeChallenge))
            return Invalid<TokenResponse>(InvalidGrant, "code_verifier שגוי");

        var now = time.GetUtcNow();
        var grantId = Guid.NewGuid();
        var refreshToken = OAuthTokens.CreateRefreshToken(grantId);

        await grants.AddAsync(
            new AgentGrant
            {
                Id = grantId,
                ClientName = authorization.ClientName,
                RefreshTokenHash = OAuthTokens.Hash(refreshToken),
                CreatedAt = now,
                RefreshedAt = now,
                ExpiresAt = now + OAuthTokens.RefreshTokenLifetime,
            }
        );

        return Result<TokenResponse>.Success(Tokens(grantId, refreshToken));
    }

    /// <summary>
    /// מחליף טוקן רענון בזוג טוקנים חדש. הטוקן הישן מפסיק לעבוד מיד, והתוקף של החיבור מתארך.
    /// </summary>
    public async Task<Result<TokenResponse>> RefreshAsync(string? refreshToken)
    {
        var grant = OAuthTokens.GrantIdOfRefreshToken(refreshToken) is { } grantId
            ? await grants.GetByIdAsync(grantId)
            : null;

        var now = time.GetUtcNow();
        if (
            grant is null
            || grant.ExpiresAt <= now
            || !OAuthTokens.SameHash(OAuthTokens.Hash(refreshToken!), grant.RefreshTokenHash)
        )
        {
            return Invalid<TokenResponse>(InvalidGrant, "טוקן הרענון לא תקין, פג או בוטל");
        }

        var newRefreshToken = OAuthTokens.CreateRefreshToken(grant.Id);
        await grants.UpdateAsync(
            grant with
            {
                RefreshTokenHash = OAuthTokens.Hash(newRefreshToken),
                RefreshedAt = now,
                ExpiresAt = now + OAuthTokens.RefreshTokenLifetime,
            }
        );

        return Result<TokenResponse>.Success(Tokens(grant.Id, newRefreshToken));
    }

    /// <summary>טוקן גישה תקף: לא פג, והחיבור שלו עדיין קיים במסד (כלומר לא בוטל).</summary>
    public async Task<bool> IsValidAccessTokenAsync(string token)
    {
        if (tokens.ReadAccessToken(token) is not { } grantId)
            return false;

        var grant = await grants.GetByIdAsync(grantId);
        return grant is not null && grant.ExpiresAt > time.GetUtcNow();
    }

    private TokenResponse Tokens(Guid grantId, string refreshToken) =>
        new(
            tokens.CreateAccessToken(grantId),
            "Bearer",
            (int)OAuthTokens.AccessTokenLifetime.TotalSeconds,
            refreshToken
        );

    private static Result<T> Invalid<T>(string error, string description) =>
        Result<T>.Invalid(new Dictionary<string, string[]> { [error] = [description] });
}
