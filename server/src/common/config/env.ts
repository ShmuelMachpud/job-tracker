import { z } from "zod";

/** כל ההגדרות של השרת, נקראות פעם אחת ממשתני הסביבה. חסר ערך = השרת לא עולה. */
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production"]).default("development"),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().min(1),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  ALLOWED_EMAIL: z.email(),
  SESSION_SECRET: z.string().min(32),
  PUBLIC_URL: z.url(),
});

export const env = envSchema.parse(process.env);
export const isProduction = env.NODE_ENV === "production";
