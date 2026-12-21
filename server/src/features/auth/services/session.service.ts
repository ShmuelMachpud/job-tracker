import type { Request, Response } from "express";
import { isProduction } from "../../../common/config/env.js";

/** העוגייה נחתמת עם SESSION_SECRET (cookie-parser), כך שאי אפשר לזייף אותה. */
const COOKIE_NAME = "jobtracker.auth";
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 ימים

export function startSession(res: Response, email: string): void {
  res.cookie(COOKIE_NAME, email, {
    signed: true,
    httpOnly: true, // JavaScript באתר לא יכול לקרוא אותה
    sameSite: "lax", // אתרים אחרים לא יכולים לשלוח בשמך בקשות שמשנות נתונים
    secure: isProduction,
    maxAge: MAX_AGE_MS,
  });
}

export function endSession(res: Response): void {
  res.clearCookie(COOKIE_NAME);
}

/** המייל של המשתמש המחובר, או null. */
export function getSessionEmail(req: Request): string | null {
  const value: unknown = req.signedCookies[COOKIE_NAME];
  return typeof value === "string" ? value : null;
}
