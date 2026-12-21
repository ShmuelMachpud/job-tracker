import { randomBytes } from "node:crypto";
import { Router } from "express";
import { isProduction } from "../../../common/config/env.js";
import {
  buildLoginUrl,
  CALLBACK_PATH,
  exchangeCodeForEmail,
  isAllowedEmail,
} from "../services/google.service.js";
import { endSession, getSessionEmail, startSession } from "../services/session.service.js";

const STATE_COOKIE = "jobtracker.oauth-state";

export const authRouter = Router();

/** מעביר ל-Google. ה-state נשמר בעוגייה ונבדק כשחוזרים, נגד זיוף של החזרה. */
authRouter.get("/auth/login", (_req, res) => {
  const state = randomBytes(16).toString("hex");
  res.cookie(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    maxAge: 10 * 60 * 1000,
  });
  res.redirect(buildLoginUrl(state));
});

/** Google מחזיר לכאן. מייל לא מורשה לא מקבל עוגייה בכלל. */
authRouter.get(CALLBACK_PATH, async (req, res) => {
  const { code, state } = req.query;
  const expectedState: unknown = req.cookies[STATE_COOKIE];
  res.clearCookie(STATE_COOKIE);

  if (typeof code !== "string" || typeof state !== "string" || state !== expectedState) {
    res.status(400).send("ההתחברות נכשלה. נסה שוב.");
    return;
  }

  const email = await exchangeCodeForEmail(code);
  if (!isAllowedEmail(email)) {
    res.status(403).send("החשבון הזה לא מורשה להיכנס.");
    return;
  }

  startSession(res, email);
  res.redirect("/");
});

authRouter.post("/auth/logout", (_req, res) => {
  endSession(res);
  res.status(204).end();
});

/** מי מחובר. האתר שואל את זה בעלייה, ו-401 שולח אותו לדף ההתחברות. */
authRouter.get("/auth/me", (req, res) => {
  const email = getSessionEmail(req);
  if (!isAllowedEmail(email)) {
    res.status(401).json({ error: "צריך להתחבר" });
    return;
  }
  res.json({ email });
});
