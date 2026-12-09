using System.Text.Json.Serialization;

namespace Server.Features.OAuth.Contracts;

/// <summary>
/// מה ש־/mcp מגן עליו, ומי מנפיק לו טוקנים (RFC 9728).
/// הסוכן מגיע לכאן מהכותרת WWW-Authenticate של תשובת 401.
/// </summary>
public record ProtectedResourceMetadata(
    [property: JsonPropertyName("resource")] string Resource,
    [property: JsonPropertyName("authorization_servers")]
        IReadOnlyList<string> AuthorizationServers,
    [property: JsonPropertyName("bearer_methods_supported")]
        IReadOnlyList<string> BearerMethodsSupported
);

/// <summary>הכתובות של שרת ההרשאות ומה הוא תומך בו (RFC 8414).</summary>
public record AuthorizationServerMetadata(
    [property: JsonPropertyName("issuer")] string Issuer,
    [property: JsonPropertyName("authorization_endpoint")] string AuthorizationEndpoint,
    [property: JsonPropertyName("token_endpoint")] string TokenEndpoint,
    [property: JsonPropertyName("registration_endpoint")] string RegistrationEndpoint,
    [property: JsonPropertyName("response_types_supported")]
        IReadOnlyList<string> ResponseTypesSupported,
    [property: JsonPropertyName("grant_types_supported")] IReadOnlyList<string> GrantTypesSupported,
    [property: JsonPropertyName("code_challenge_methods_supported")]
        IReadOnlyList<string> CodeChallengeMethodsSupported,
    [property: JsonPropertyName("token_endpoint_auth_methods_supported")]
        IReadOnlyList<string> TokenEndpointAuthMethodsSupported
);
