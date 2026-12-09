using System.Text.Json.Serialization;

namespace Server.Features.OAuth.Contracts;

/// <summary>התשובה של /oauth/token, בפורמט של התקן (RFC 6749).</summary>
public record TokenResponse(
    [property: JsonPropertyName("access_token")] string AccessToken,
    [property: JsonPropertyName("token_type")] string TokenType,
    [property: JsonPropertyName("expires_in")] int ExpiresIn,
    [property: JsonPropertyName("refresh_token")] string RefreshToken
);

/// <summary>שגיאה בפורמט של התקן. Error הוא קוד קבוע, למשל invalid_grant.</summary>
public record OAuthError(
    [property: JsonPropertyName("error")] string Error,
    [property: JsonPropertyName("error_description")] string Description
);
