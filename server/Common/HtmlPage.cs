namespace Server.Common;

public static class HtmlPage
{
    /// <summary>
    /// דף HTML קטן ופשוט, לדפים שמוצגים לפני שהאתר עצמו נטען (התחברות, אישור גישה לסוכן).
    /// message לא מקודד: מי שמכניס לתוכו טקסט מבחוץ מקודד אותו בעצמו.
    /// </summary>
    public static IResult Create(string title, string message, string actionHtml, int statusCode) =>
        Results.Content(
            $$"""
            <!doctype html>
            <html lang="he" dir="rtl">
            <head>
              <meta charset="utf-8" />
              <meta name="viewport" content="width=device-width, initial-scale=1" />
              <title>{{title}} · JobTracker</title>
              <style>
                body { margin: 0; min-height: 100vh; display: grid; place-items: center;
                       font-family: system-ui, sans-serif; background: #edf3fc; color: #1b1b1f; }
                main { background: #fff; border: 1px solid #c4c6d0; border-radius: 16px;
                       padding: 32px; max-width: 360px; text-align: center; }
                h1 { margin: 0 0 8px; font-size: 1.5rem; }
                p { margin: 0 0 20px; color: #44474e; }
                a, button { display: inline-block; padding: 10px 20px; border-radius: 999px;
                            background: #1a5fd0; color: #fff; text-decoration: none;
                            border: 0; font: inherit; cursor: pointer; }
              </style>
            </head>
            <body>
              <main>
                <h1>{{title}}</h1>
                <p>{{message}}</p>
                {{actionHtml}}
              </main>
            </body>
            </html>
            """,
            "text/html; charset=utf-8",
            statusCode: statusCode
        );
}
