import path from "node:path";
import cookieParser from "cookie-parser";
import express from "express";
import { env } from "./common/config/env.js";
import { errorHandler } from "./common/middleware/error-handler.js";
import { requireOwner } from "./features/auth/middleware/require-owner.js";
import { authRouter } from "./features/auth/routes/auth.routes.js";

/** בונה את האפליקציה: התחברות, נתיבי ה-API, והאתר הבנוי (בפרודקשן). */
export function createApp() {
  const app = express();
  app.set("trust proxy", 1); // Render יושב לפני השרת
  app.use(express.json());
  app.use(cookieParser(env.SESSION_SECRET));

  // התחברות: פתוח לכולם
  app.use(authRouter);

  // API: רק למשתמש המחובר. כל פיצ'ר מוסיף כאן את הנתיבים שלו
  const api = express.Router();
  api.use(requireOwner);
  api.get("/health", (_req, res) => {
    res.json({ ok: true });
  });
  api.use((_req, res) => {
    res.status(404).json({ error: "הנתיב לא קיים" });
  });
  app.use("/api", api);

  // האתר הבנוי. כל נתיב שאינו קובץ מחזיר את index.html, ו-React מחליט מה להציג
  const clientDist = path.resolve(import.meta.dirname, "../../client/dist");
  app.use(express.static(clientDist));
  app.get("/{*path}", (_req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });

  app.use(errorHandler);
  return app;
}
