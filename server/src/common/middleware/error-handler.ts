import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

/** כל שגיאה שלא טופלה מגיעה לכאן. שגיאת ולידציה = 400, כל השאר = 500. */
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({ error: "נתונים לא תקינים", issues: error.issues });
    return;
  }
  console.error(error);
  res.status(500).json({ error: "שגיאה בשרת" });
};
