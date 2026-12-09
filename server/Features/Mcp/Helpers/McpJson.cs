using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.Unicode;
using ModelContextProtocol;

namespace Server.Features.Mcp.Helpers;

/// <summary>
/// הגדרות JSON לכלים: ברירת המחדל של MCP, עם שני שינויים.
/// סוגים (enum) נכתבים כמו ב־API של האתר, למשל "sentCv" ולא "SentCv".
/// עברית נכתבת כמו שהיא, ולא כ־\u05D2: קריא יותר, וחוסך לסוכן טוקנים.
/// </summary>
public static class McpJson
{
    public static readonly JsonSerializerOptions Options = Create();

    private static JsonSerializerOptions Create()
    {
        var options = new JsonSerializerOptions(McpJsonUtilities.DefaultOptions);

        // בראש הרשימה, לפני הממיר של ברירת המחדל של MCP: הראשון שמתאים הוא זה שנבחר
        options.Converters.Insert(0, new JsonStringEnumConverter(JsonNamingPolicy.CamelCase));
        options.Encoder = JavaScriptEncoder.Create(UnicodeRanges.All);
        options.MakeReadOnly();
        return options;
    }
}
