# JobTracker

מערכת אישית למעקב אחרי חיפוש עבודה: לאן הגשתי, באיזה שלב כל משרה נמצאת, ומה צריך לעשות הלאה.

**האתר:** https://job-tracker-cuhm.onrender.com (נכנסים עם חשבון Google המורשה בלבד)

## מה יש בה

- **סרגל עליון:** ראשי · משרות · אנשים · ארגונים (חברות / חברות השמה) · פלטפורמות · פעולות, עם חיפוש כללי (אדם, ארגון או משרה) וכפתור "הוספה" אחד למשרה, אדם, ארגון או פעולה.
- **מסך ראשי:** מה לעשות היום, תמונת מצב ופעולות אחרונות. הטבלה המלאה של המשרות נמצאת ב"משרות".
- **תמונת מצב:** סה״כ משרות, פעילות, כמה הגיעו לראיון, ואחוז התגובה מהחברות.
- **צריך לעקוב:** משרות שהגיע מועד הפעולה הבאה שלהן, או שהוגשו לפני 7 ימים ויותר בלי תגובה.
- **רשימת המשרות** עם חיפוש וסינון לפי סטטוס. את הסטטוס משנים ישירות מהשורה, וכל שינוי נרשם בהיסטוריה.
- **הוספה ועריכה** בחלון אחד, כולל חילוץ פרטים אוטומטי מקישור למשרה.
- **סטטוסים:** טרם הוגשה, הוגש, סינון ראשוני, ראיון, מטלת בית, הצעה, נדחה, אין מענה.
- **אנשים:** לכל אדם שייכות (עובד בארגון, עצמאי או היכרות אישית). למשרה יכולים להיות כמה אנשים, לכל אחד תפקיד בה: מפרסם, מגייס, מפנה או מנהל מגייס.
- **יומן פעולות:** כל מה שעשיתי או שעשו מולי (שלחתי קו״ח, הודעה, בקשת התחברות, שיחה, ראיון ועוד), עם תאריך וערוץ. פעולה יכולה להיות קשורה לאדם, למשרה, לארגון, או לאף אחד מהם. "שלחתי קו״ח" על משרה שעוד לא הוגשה מעדכן אותה ל"הוגש".
- **רשימות מנוהלות:** חברות, חברות השמה ופלטפורמות (איפה מצאתי את המשרה), כל אחת עם עמוד משלה. במשרה בוחרים מהרשימה, ושם חדש נוסף אליה בשמירה.

האפיון של אנשי הקשר, הרשימות והפלטפורמות: [`docs/spec-sources-recruiters.md`](docs/spec-sources-recruiters.md).

## טכנולוגיות

| חלק | טכנולוגיה |
|---|---|
| אתר | Angular 22, ‏Angular Material |
| שרת | ‏.NET 10, ‏Minimal API, ‏Entity Framework Core |
| מסד נתונים | Postgres ב־[Neon](https://neon.tech) |
| התחברות | Google, דרך עוגייה מוצפנת, למייל אחד מורשה |
| אירוח | [Render](https://render.com), מתוך `Dockerfile` |

## מבנה הפרויקט

```
job-tracker/
├── client/                  האתר (Angular)
│   └── src/app/
│       ├── applications/    כל מה שקשור למשרות
│       │   ├── models/      צורת הנתונים, מקבילה לחוזים בשרת
│       │   ├── data/        פנייה לשרת (HttpClient)
│       │   ├── state/       ApplicationsStore: הרשימה בזיכרון, מקור האמת של המסך
│       │   ├── logic/       חוקים כפונקציות טהורות: סינון, מדדים, "צריך לעקוב"
│       │   ├── forms/       מבנה הטופס והמרה לבקשה לשרת
│       │   ├── components/  רכיבי תצוגה: טבלה, חלון, מדדים ועוד
│       │   └── applications-page/  המסך, שמחבר בין ה־Store לרכיבים
│       ├── home/            המסך הראשי
│       ├── people/          אנשים
│       ├── activities/      יומן הפעולות: המסך המרכזי, וטופס וציר זמן שמשמשים גם בעמודי אדם ומשרה
│       ├── catalogs/        הרשימות המנוהלות: ארגונים (חברות וחברות השמה) ופלטפורמות
│       ├── auth/            התחברות: מעבר לדף ההתחברות ב־401, והמשתמש המחובר
│       └── layout/          המסגרת של האפליקציה: הסרגל העליון, החיפוש הכללי וכפתור ההוספה
│
├── server/                  השרת (.NET)
│   ├── Features/            תיקייה לכל פיצ׳ר: Applications, Organizations, People,
│   │   │                    Catalogs, Activities, JobExtraction, Auth, Mcp, OAuth
│   │   └── Applications/    לדוגמה. בכל פיצ׳ר אותן תת־תיקיות, לפי הצורך:
│   │       ├── Entities/    הישויות והרשימות הקבועות (enum)
│   │       ├── Data/        הגדרות הטבלאות ב־EF וה־Repository
│   │       ├── Services/    החוקים העסקיים
│   │       ├── Endpoints/   נתיבי HTTP. רק מתרגמים בין HTTP לשירות
│   │       ├── Contracts/   מה שעובר בין האתר לשרת
│   │       └── Tools/       רק ב־Mcp: הכלים שסוכן AI קורא להם
│   ├── Data/                מה שמשותף לכל הפיצ׳רים: ה־DbContext והחיבור למסד
│   ├── Migrations/          היסטוריית המבנה של המסד
│   └── Common/              התחברות, CORS, תוצאות והגדרות JSON
│
└── Dockerfile               בונה את האתר ואת השרת, ומריץ הכול כשרת אחד
```

**העיקרון:** כל שכבה יודעת רק את מה שהיא צריכה. ה־Endpoints לא יודעים איפה הנתונים נשמרים, השירות לא יודע מה זה HTTP, וה־Repository לא יודע מה החוקים. בזכות זה המעבר מקובץ JSON ל־SQLite ואחר כך ל־Postgres שינה רק את שכבת ה־Data.

## הרצה במחשב

### מה צריך
- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- [Node.js 24](https://nodejs.org)
- מסד Postgres לפיתוח. אצלנו: הענף `dev` ב־Neon.
- אפליקציית התחברות ב־Google Cloud Console, עם כתובת ההחזרה `http://localhost:5228/signin-google`.

### הגדרות סודיות (פעם אחת)
הסודות נשמרים ב־User Secrets, מחוץ לתיקיית הפרויקט, ולעולם לא נכנסים ל־git:

```bash
cd server
dotnet user-secrets set "ConnectionStrings:Jobs" 'Host=...; Database=...; Username=...; Password=...; SSL Mode=VerifyFull'
dotnet user-secrets set "Authentication:Google:ClientId" '...'
dotnet user-secrets set "Authentication:Google:ClientSecret" '...'
dotnet user-secrets set "Auth:AllowedEmail" 'המייל-המורשה@gmail.com'
```

### הרצה
שני טרמינלים:

```bash
# שרת, על http://localhost:5228
cd server
dotnet run
```

```bash
# אתר, על http://localhost:4200
cd client
npm install
npm start
```

בהפעלה הראשונה השרת יוצר את הטבלאות במסד לבד (`MigrateAsync`).

### שינוי במבנה המסד
אחרי שינוי במודל או בהגדרות הטבלאות:

```bash
cd server
dotnet ef migrations add שם-השינוי
```

השינוי ירוץ על המסד בהפעלה הבאה של השרת, גם במחשב וגם בענן. הכלי `dotnet-ef` מוגדר ב־`dotnet-tools.json`, ומותקן עם `dotnet tool restore`.

## פריסה

**כל מיזוג ל־`main` מעלה גרסה חדשה לבד.** ‏Render מושך את הקוד, בונה לפי ה־`Dockerfile`, ומעביר את התנועה לגרסה החדשה רק אחרי ש־`/health` עונה.

**משתני הסביבה ב־Render:**

| משתנה | מה הוא |
|---|---|
| `ConnectionStrings__Jobs` | מחרוזת החיבור לענף `production` ב־Neon |
| `Authentication__Google__ClientId` | מזהה אפליקציית ההתחברות ב־Google |
| `Authentication__Google__ClientSecret` | הסוד של אפליקציית ההתחברות |
| `Auth__AllowedEmail` | המייל היחיד שמורשה להיכנס |
| `Auth__AgentToken` | לא חובה. הטוקן של סוכן AI ל־`/mcp`, לפחות 32 תווים. בלעדיו הגישה לסוכן כבויה |
| `ASPNETCORE_FORWARDEDHEADERS_ENABLED` | `true`. ‏Render מעביר לשרת בקשות HTTPS כ־HTTP, וזה מחזיר לשרת את הכתובת המקורית |

**שירות שמשאיר את השרת ער:** ‏UptimeRobot פונה ל־`/health` כל 5 דקות, ושולח מייל אם האתר לא עונה. ‏`/health` לא פונה למסד, כדי שהמסד ב־Neon יוכל להירדם כשלא משתמשים באתר.

## גישה לסוכן AI (MCP)

סוכן כמו Claude יכול להוסיף ולעדכן משרות, אנשים, ארגונים ופעולות, בלי האתר.
השרת חושף בכתובת `/mcp` שרת [MCP](https://modelcontextprotocol.io): רשימת כלים עם תיאורים, שהסוכן בוחר מתוכם לבד.
כל כלי קורא לאותו שירות שהאתר קורא לו, ולכן כל החוקים נשמרים (היסטוריית סטטוסים, "שלחתי קו״ח" אוטומטי, בדיקות).
אין כלי מחיקה ואין מיזוג: את אלה עושים רק באתר.

**הכלים:** `search`, `list_jobs`, `list_platforms`, `get_job`, `add_job`, `update_job`, `change_job_status`, `link_person_to_job`, `set_job_next_action`, `get_person`, `add_person`, `update_person`, `set_person_next_action`, `add_organization`, `update_organization`, `log_activity`.

**שתי דרכים להתחבר:**

**א. אפליקציית Claude (אתר, דסקטופ, מובייל), עם OAuth.** אין טוקן להעתיק:
1. ב־Claude: Settings ← Connectors ← Add custom connector, עם הכתובת `https://job-tracker-cuhm.onrender.com/mcp`.
2. נפתח דף ההתחברות של האתר (Google, כמו תמיד), ואחריו דף "אישור גישה". לוחצים "אישור".
3. Claude חוזר עם טוקן גישה לשעה, ומרענן אותו לבד. החיבור נשמר בטבלה `AgentGrants`, ופג אחרי 30 יום בלי שימוש.

הסדר מאחורי הקלעים (`Features/OAuth`): ‏`/mcp` מחזיר 401 עם הכתובת `/.well-known/oauth-protected-resource`. משם Claude מגיע ל־`/.well-known/oauth-authorization-server`, נרשם ב־`/oauth/register`, פותח לך את `/oauth/authorize`, ומחליף את הקוד בטוקנים ב־`/oauth/token` (עם PKCE).
מותר לחזור רק לאפליקציית Claude או ל־localhost, כדי שאף אחד לא יוכל לקבל קוד בשמך דרך קישור.

**ב. Claude Code, עם טוקן קבוע:**
1. יוצרים טוקן אקראי:
   ```bash
   openssl rand -hex 32
   ```
   או ב־PowerShell:
   ```powershell
   [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
   ```
2. שומרים אותו בשרת. במחשב: `dotnet user-secrets set "Auth:AgentToken" '...'`. ב־Render: משתנה הסביבה `Auth__AgentToken`.
3. מחברים:
   ```bash
   claude mcp add --transport http jobtracker https://job-tracker-cuhm.onrender.com/mcp --header "Authorization: Bearer הטוקן"
   ```

**ביטול גישה:**
- חיבור OAuth: מוחקים את השורה שלו בטבלה `AgentGrants` (ב־Neon). הטוקנים שלו מפסיקים לעבוד מיד.
- טוקן קבוע: מחליפים או מוחקים את `Auth__AgentToken` ב־Render. הטוקן הישן מפסיק לעבוד אחרי שהשרת עולה מחדש.

## אבטחה

- **כל נתיב דורש התחברות כברירת מחדל,** חוץ מ־`/auth` ו־`/health`. נתיב חדש מוגן אוטומטית.
- **טוקן הסוכן (קבוע או מ־OAuth) פותח רק את `/mcp`,** ולא את שאר ה־API. הוא נשלח רק בכותרת `Authorization`, ונבדק בהשוואה בזמן קבוע. ‏`/mcp` לא מקבל את עוגיית האתר.
- **רק מייל אחד נכנס,** והבדיקה נעשית גם בזמן ההתחברות וגם בכל בקשה. בנוסף, אפליקציית ההתחברות ב־Google נשארת במצב Testing, ולכן רק משתמשים שברשימה יכולים להתחבר בכלל.
- **מפתחות ההצפנה של העוגייה נשמרים במסד,** כדי שההתחברות תישאר בתוקף אחרי עדכון גרסה.
- **חילוץ פרטים מקישור** מתחבר רק לכתובות ציבוריות באינטרנט, כדי שאי אפשר יהיה לגרום לשרת לפנות לשירותים פנימיים.
