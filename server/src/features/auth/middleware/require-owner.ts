import type { RequestHandler } from "express";
import { isAllowedEmail } from "../services/google.service.js";
import { getSessionEmail } from "../services/session.service.js";

/** כל נתיב תחת /api עובר כאן: רק המייל המורשה נכנס. */
export const requireOwner: RequestHandler = (req, res, next) => {
  if (!isAllowedEmail(getSessionEmail(req))) {
    res.status(401).json({ error: "צריך להתחבר" });
    return;
  }
  next();
};
