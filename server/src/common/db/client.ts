import { drizzle } from "drizzle-orm/node-postgres";
import { env } from "../config/env.js";

/** חיבור אחד למסד הנתונים לכל השרת. */
export const db = drizzle(env.DATABASE_URL);
