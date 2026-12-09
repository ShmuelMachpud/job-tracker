using System.Net;
using Microsoft.AspNetCore.Mvc;
using Server.Common;
using Server.Features.OAuth.Contracts;
using Server.Features.OAuth.Services;

namespace Server.Features.OAuth.Endpoints;

/// <summary>
/// הנתיבים של שרת ההרשאות. הסדר כאן הוא הסדר שבו הסוכן עובר בהם. ראו OAuthService.
/// פתוחים בלי התחברות: הכתובות הקבועות (.well-known), הרישום והטוקן. הסוכן פונה אליהם בעצמו.
/// דף האישור (/oauth/authorize) מוגן כמו כל האתר: רק אתה, אחרי התחברות עם Google.
/// </summary>
public static class OAuthEndpoints
{
    public static void MapOAuthEndpoints(this IEndpointRouteBuilder app)
    {
        // Claude מחפש את הכתובת גם בלי ההפניה מה־401, ואז גם עם הנתיב של שרת ה־MCP בסוף
        app.MapGet(OAuthUrls.ResourceMetadataPath, ResourceMetadata).AllowAnonymous();
        app.MapGet(OAuthUrls.ResourceMetadataPath + OAuthUrls.McpPath, ResourceMetadata)
            .AllowAnonymous();
        app.MapGet(OAuthUrls.AuthorizationServerMetadataPath, AuthorizationServerMetadata)
            .AllowAnonymous();

        app.MapPost(OAuthUrls.RegisterPath, Register).AllowAnonymous();

        app.MapGet(OAuthUrls.AuthorizePath, ShowConsent);

        // טופס בלי Antiforgery: מה שמגן כאן הוא ה־ticket, שאפשר לקבל רק מדף האישור עצמו,
        // והעוגייה (SameSite=Lax), שלא נשלחת בטופס שמגיע מאתר אחר
        app.MapPost(OAuthUrls.AuthorizePath, Approve).DisableAntiforgery();

        app.MapPost(OAuthUrls.TokenPath, Token).AllowAnonymous().DisableAntiforgery();
    }

    private static IResult ResourceMetadata(HttpRequest request) =>
        Results.Ok(
            new ProtectedResourceMetadata(
                OAuthUrls.Resource(request),
                [OAuthUrls.Origin(request)],
                ["header"]
            )
        );

    private static IResult AuthorizationServerMetadata(HttpRequest request)
    {
        var origin = OAuthUrls.Origin(request);
        return Results.Ok(
            new AuthorizationServerMetadata(
                origin,
                origin + OAuthUrls.AuthorizePath,
                origin + OAuthUrls.TokenPath,
                origin + OAuthUrls.RegisterPath,
                ["code"],
                ["authorization_code", "refresh_token"],
                ["S256"],
                ["none"]
            )
        );
    }

    private static IResult Register(ClientRegistrationRequest request, OAuthService service)
    {
        var result = service.Register(request);
        return result.Status == ResultStatus.Success
            ? Results.Created((string?)null, result.Value)
            : OAuthErrorResult(result);
    }

    /// <summary>שמות הפרמטרים בכתובת לפי התקן (snake_case).</summary>
    private static IResult ShowConsent(
        [FromQuery(Name = "response_type")] string? responseType,
        [FromQuery(Name = "client_id")] string? clientId,
        [FromQuery(Name = "redirect_uri")] string? redirectUri,
        [FromQuery(Name = "code_challenge")] string? codeChallenge,
        [FromQuery(Name = "code_challenge_method")] string? codeChallengeMethod,
        [FromQuery(Name = "state")] string? state,
        OAuthService service
    )
    {
        var result = service.PrepareConsent(
            new AuthorizeRequest(
                responseType,
                clientId,
                redirectUri,
                codeChallenge,
                codeChallengeMethod,
                state
            )
        );

        if (result.Status != ResultStatus.Success)
            return ErrorPage(result.Errors);

        var consent = result.Value!;
        return HtmlPage.Create(
            "אישור גישה",
            $"<b>{Encode(consent.ClientName)}</b> מבקש גישה לנתונים ב־JobTracker: לקרוא, להוסיף ולעדכן."
                + $" אחרי האישור תחזור אל {Encode(consent.RedirectHost)}.",
            $"""
            <form method="post" action="{OAuthUrls.AuthorizePath}">
              <input type="hidden" name="ticket" value="{Encode(consent.Ticket)}" />
              <button type="submit">אישור</button>
            </form>
            """,
            StatusCodes.Status200OK
        );
    }

    private static IResult Approve([FromForm] string? ticket, OAuthService service)
    {
        var result = service.Approve(ticket);
        return result.Status == ResultStatus.Success
            ? Results.Redirect(result.Value!)
            : ErrorPage(result.Errors);
    }

    /// <summary>הסוכן שולח טופס (form), לפי התקן. grant_type קובע אם זו החלפת קוד או רענון.</summary>
    private static async Task<IResult> Token(HttpRequest request, OAuthService service)
    {
        if (!request.HasFormContentType)
            return OAuthError(
                OAuthService.InvalidRequest,
                "צריך application/x-www-form-urlencoded"
            );

        var form = await request.ReadFormAsync();
        var result = form["grant_type"].ToString() switch
        {
            "authorization_code" => await service.ExchangeCodeAsync(
                form["code"],
                form["client_id"],
                form["redirect_uri"].FirstOrDefault(),
                form["code_verifier"]
            ),
            "refresh_token" => await service.RefreshAsync(form["refresh_token"]),
            _ => null,
        };

        if (result is null)
            return OAuthError(OAuthService.UnsupportedGrantType, "grant_type לא נתמך");

        return result.Status == ResultStatus.Success
            ? Results.Ok(result.Value)
            : OAuthErrorResult(result);
    }

    /// <summary>תשובת שגיאה לפי התקן: 400 עם error ו־error_description. ראו OAuthService.</summary>
    private static IResult OAuthErrorResult<T>(Result<T> result)
    {
        var (error, descriptions) = result.Errors.First();
        return OAuthError(error, descriptions.FirstOrDefault() ?? error);
    }

    private static IResult OAuthError(string error, string description) =>
        Results.BadRequest(new OAuthError(error, description));

    private static IResult ErrorPage(IReadOnlyDictionary<string, string[]> errors) =>
        HtmlPage.Create(
            "אי אפשר לאשר",
            Encode(errors.Values.SelectMany(e => e).FirstOrDefault() ?? "הבקשה לא תקינה"),
            "",
            StatusCodes.Status400BadRequest
        );

    private static string Encode(string value) => WebUtility.HtmlEncode(value);
}
