import { env } from "../../../common/config/env.js";

/**
 * התחברות עם Google בשיטת Authorization Code.
 * Google מחזיר את המשתמש ל-CALLBACK_PATH עם קוד, והשרת מחליף אותו במייל.
 * הנתיב זהה לזה של המערכת הקודמת, כך שאין צורך לשנות הגדרות ב-Google Cloud.
 */
export const CALLBACK_PATH = "/signin-google";

const redirectUri = () => new URL(CALLBACK_PATH, env.PUBLIC_URL).toString();

export function buildLoginUrl(state: string): string {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri(),
    response_type: "code",
    scope: "openid email",
    state,
  }).toString();
  return url.toString();
}

/** מחליף את הקוד מ-Google במייל המאומת של המשתמש. */
export async function exchangeCodeForEmail(code: string): Promise<string | null> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri(),
      grant_type: "authorization_code",
    }),
  });
  if (!response.ok) return null;

  // ה-id_token הגיע ישירות מ-Google בחיבור מוצפן, לכן מספיק לפענח אותו בלי לבדוק חתימה
  const { id_token } = (await response.json()) as { id_token?: string };
  const payload = id_token?.split(".")[1];
  if (!payload) return null;

  const claims = JSON.parse(Buffer.from(payload, "base64url").toString()) as {
    email?: string;
    email_verified?: boolean;
  };
  return claims.email && claims.email_verified ? claims.email : null;
}

export function isAllowedEmail(email: string | null): email is string {
  return email?.toLowerCase() === env.ALLOWED_EMAIL.toLowerCase();
}
