namespace Server.Features.OAuth.Contracts;

/// <summary>
/// הפרמטרים של /oauth/authorize, כפי שהסוכן שולח אותם בכתובת.
/// השמות בכתובת בפורמט של התקן (client_id וכו׳). ראו OAuthEndpoints.
/// </summary>
public record AuthorizeRequest(
    string? ResponseType,
    string? ClientId,
    string? RedirectUri,
    string? CodeChallenge,
    string? CodeChallengeMethod,
    string? State
);

/// <summary>מה שמוצג בדף האישור: מי מבקש גישה, ולאן הוא יחזור. Ticket נשלח חזרה כשמאשרים.</summary>
public record ConsentDetails(string ClientName, string RedirectHost, string Ticket);
