using System.Text.Json.Serialization;

namespace Server.Features.OAuth.Contracts;

/// <summary>
/// רישום של סוכן (Dynamic Client Registration, RFC 7591). הסוכן נרשם לבד לפני ההתחברות הראשונה.
/// השמות בפורמט של התקן (snake_case), ולא כמו בשאר ה־API.
/// </summary>
public record ClientRegistrationRequest(
    [property: JsonPropertyName("redirect_uris")] IReadOnlyList<string>? RedirectUris,
    [property: JsonPropertyName("client_name")] string? ClientName
);

public record ClientRegistrationResponse(
    [property: JsonPropertyName("client_id")] string ClientId,
    [property: JsonPropertyName("client_name")] string ClientName,
    [property: JsonPropertyName("redirect_uris")] IReadOnlyList<string> RedirectUris,
    [property: JsonPropertyName("grant_types")] IReadOnlyList<string> GrantTypes,
    [property: JsonPropertyName("response_types")] IReadOnlyList<string> ResponseTypes,
    [property: JsonPropertyName("token_endpoint_auth_method")] string TokenEndpointAuthMethod,
    [property: JsonPropertyName("client_id_issued_at")] long ClientIdIssuedAt
);
