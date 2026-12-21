# JobTracker

מערכת אישית ופשוטה למעקב אחרי חיפוש עבודה.

**האתר:** https://job-tracker-cuhm.onrender.com (נכנסים עם חשבון Google המורשה בלבד)

## טכנולוגיות

| חלק | טכנולוגיה |
|---|---|
| אתר | React + TypeScript, ‏Vite, ‏React Router |
| שרת | Node + Express + TypeScript |
| מסד נתונים | Postgres ב־[Neon](https://neon.tech), דרך Drizzle ORM |
| התחברות | Google, לעוגייה חתומה, למייל אחד מורשה |
| אירוח | [Render](https://render.com), מתוך `Dockerfile` |

## מבנה הפרויקט

תיקייה לכל פיצ'ר, ובתוכה תת־תיקייה לכל סוג קובץ.

```
job-tracker/
├── server/                      השרת
│   └── src/
│       ├── index.ts             נקודת הכניסה: מעלה את השרת
│       ├── app.ts               בונה את האפליקציה ומחבר את הנתיבים של כל פיצ'ר
│       ├── common/              מה שמשותף לכל הפיצ'רים
│       │   ├── config/          משתני הסביבה, נבדקים בעלייה
│       │   ├── db/              החיבור למסד הנתונים
│       │   └── middleware/      טיפול בשגיאות
│       └── features/
│           └── auth/            התחברות
│               ├── routes/      נתיבי HTTP
│               ├── services/    הלוגיקה (Google, העוגייה)
│               └── middleware/  חסימת /api למי שלא מחובר
│
└── client/                      האתר
    └── src/
        ├── main.tsx             נקודת הכניסה
        ├── app/                 הנתיבים, המסגרת והעיצוב הכללי
        ├── common/api/          פנייה לשרת (fetch)
        └── features/
            └── auth/
                ├── api/         פניות לשרת של הפיצ'ר
                ├── hooks/       לוגיקה של React
                └── components/  רכיבי תצוגה
```

## הרצה מקומית

צריך Node 22 ומעלה.

1. **שרת:** בתיקייה `server`, להעתיק את `.env.example` ל־`.env` ולמלא ערכים. אחר כך:
   ```
   npm install
   npm run dev
   ```
   השרת עולה על פורט 3000.
2. **אתר:** בתיקייה `client`:
   ```
   npm install
   npm run dev
   ```
   האתר עולה על http://localhost:5173, ו־Vite מעביר לשרת את `/api`, ‏`/auth` ו־`/signin-google`.

## משתני סביבה

| משתנה | מה זה |
|---|---|
| `DATABASE_URL` | מחרוזת החיבור ל־Postgres |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | פרטי ההתחברות מ־Google Cloud |
| `ALLOWED_EMAIL` | המייל היחיד שמורשה להיכנס |
| `SESSION_SECRET` | מחרוזת אקראית של 32 תווים לפחות, חותמת את העוגייה |
| `PUBLIC_URL` | הכתובת הציבורית של האתר. ב־Render: כתובת האתר. בפיתוח: `http://localhost:5173` |
| `PORT` | Render קובע לבד. בפיתוח: 3000 |

ב־Google Cloud צריך שכתובת החזרה תהיה `<PUBLIC_URL>/signin-google`. זה אותו נתיב כמו במערכת הקודמת, כך שבאתר החי אין מה לשנות. לפיתוח מקומי צריך להוסיף גם `http://localhost:5173/signin-google`.
