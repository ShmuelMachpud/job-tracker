using Server.Common;
using Server.Data;
using Server.Features.Activities.Endpoints;
using Server.Features.Activities.Services;
using Server.Features.Applications.Endpoints;
using Server.Features.Applications.Services;
using Server.Features.Auth.Endpoints;
using Server.Features.Catalogs.Endpoints;
using Server.Features.Catalogs.Services;
using Server.Features.DataCompletion.Endpoints;
using Server.Features.DataCompletion.Services;
using Server.Features.Goals.Endpoints;
using Server.Features.Goals.Services;
using Server.Features.JobExtraction.Endpoints;
using Server.Features.JobExtraction.Fetching;
using Server.Features.JobExtraction.Parsing;
using Server.Features.JobExtraction.Services;
using Server.Features.Mcp.Endpoints;
using Server.Features.Mcp.Helpers;
using Server.Features.Mcp.Tools;
using Server.Features.OAuth.Endpoints;
using Server.Features.OAuth.Services;
using Server.Features.Organizations.Endpoints;
using Server.Features.Organizations.Services;
using Server.Features.People.Endpoints;
using Server.Features.People.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.ConfigureHttpJsonOptions(options => JsonSettings.Apply(options.SerializerOptions));

builder.Services.AddClientCors(builder.Configuration);
builder.Services.AddOwnerAuthentication(builder.Configuration);
builder.Services.AddSingleton(TimeProvider.System);

// משרות
builder.Services.AddDatabase(builder.Configuration);
builder.Services.AddScoped<IApplicationService, ApplicationService>();

// ארגונים: חברות מעסיקות וחברות השמה
builder.Services.AddScoped<OrganizationService>();
builder.Services.AddScoped<OrganizationLinks>();

// רשימות מנוהלות: פלטפורמות
builder.Services.AddScoped<PlatformService>();

// אנשים
builder.Services.AddScoped<IPersonService, PersonService>();
builder.Services.AddScoped<IActivityService, ActivityService>();

// השלמת נתונים: תיקונים מהירים ומיזוג כפילויות
builder.Services.AddScoped<IDataCompletionService, DataCompletionService>();
builder.Services.AddScoped<IMergeService, MergeService>();

// יעדים במסך הראשי
builder.Services.AddScoped<IGoalService, GoalService>();

// חילוץ פרטי משרה מקישור
builder
    .Services.AddHttpClient<IPageFetcher, HttpPageFetcher>(client =>
    {
        client.Timeout = TimeSpan.FromSeconds(10);
        client.DefaultRequestHeaders.UserAgent.ParseAdd(
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"
        );
        client.DefaultRequestHeaders.AcceptLanguage.ParseAdd("he,en;q=0.8");
    })
    .ConfigurePrimaryHttpMessageHandler(PublicNetworkHandler.Create);

// הסדר קובע: שכבה מוקדמת גוברת על שכבות שאחריה
builder.Services.AddSingleton<IJobPageExtractor, JsonLdJobPostingExtractor>();
builder.Services.AddSingleton<IJobPageExtractor, OpenGraphExtractor>();
builder.Services.AddSingleton<IJobPageExtractor, PageTitleExtractor>();
builder.Services.AddScoped<IJobExtractionService, JobExtractionService>();

// התחברות של סוכן AI עם OAuth: אתה מאשר אותו פעם אחת בדף, והוא מקבל טוקנים
builder.Services.AddSingleton<OAuthTokens>();
builder.Services.AddScoped<OAuthService>();

// גישה לסוכן AI (MCP): כלים שקוראים לאותם שירותים כמו האתר.
// Stateless: כל בקשה עומדת בפני עצמה, כך שהפעלה מחדש של השרת לא מנתקת את הסוכן
builder
    .Services.AddMcpServer()
    .WithHttpTransport(options => options.Stateless = true)
    .WithTools<SearchTools>(McpJson.Options)
    .WithTools<JobTools>(McpJson.Options)
    .WithTools<PersonTools>(McpJson.Options)
    .WithTools<OrganizationTools>(McpJson.Options)
    .WithTools<ActivityTools>(McpJson.Options);

// בדיקת חיים לפינג החיצוני שמשאיר את השרת ער
builder.Services.AddHealthChecks();

var app = builder.Build();

await app.PrepareDatabaseAsync();

app.UseClientCors();

// קובצי JavaScript ו־CSS של האתר מוגשים גם בלי התחברות: אין בהם נתונים.
// אין כאן UseDefaultFiles: הכתובת "/" מגיעה ל־MapFallbackToFile שלמטה, ושם היא מוגנת.
app.UseStaticFiles();

// מי המשתמש (מהעוגייה), ומה מותר לו. מכאן והלאה כל נתיב דורש התחברות, חוץ מ־/auth
app.UseAuthentication();
app.UseAuthorization();

// פתוח בלי התחברות, ומחזיר רק "Healthy". הוא בכוונה לא פונה למסד:
// פינג כל כמה דקות היה מונע מהמסד ב־Neon להירדם, ומכלה את שעות העיבוד החינמיות
app.MapHealthChecks("/health").AllowAnonymous();

app.MapAuthEndpoints();
app.MapApplicationEndpoints();
app.MapOrganizationEndpoints();
app.MapCatalogEndpoints();
app.MapPersonEndpoints();
app.MapActivityEndpoints();
app.MapDataCompletionEndpoints();
app.MapGoalEndpoints();
app.MapJobExtractionEndpoints();
app.MapOAuthEndpoints();
app.MapMcpEndpoints();

// כתובת /api שלא קיימת מחזירה 404, ולא את דף האתר
app.MapFallback("/api/{**path}", () => Results.NotFound());

// כל כתובת אחרת מחזירה את האתר, ו־Angular מחליט מה להציג
app.MapFallbackToFile("index.html");

app.Run();
