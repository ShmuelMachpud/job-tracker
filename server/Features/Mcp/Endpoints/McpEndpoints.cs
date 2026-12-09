using Server.Common;

namespace Server.Features.Mcp.Endpoints;

public static class McpEndpoints
{
    /// <summary>
    /// הכתובת שסוכן AI מתחבר אליה: /mcp.
    /// פתוח רק עם טוקן הסוכן (AgentPolicy), ולא עם עוגיית האתר.
    /// </summary>
    public static void MapMcpEndpoints(this IEndpointRouteBuilder app) =>
        app.MapMcp("/mcp").RequireAuthorization(AuthSetup.AgentPolicy);
}
