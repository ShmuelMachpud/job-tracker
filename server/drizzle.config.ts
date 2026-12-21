import { defineConfig } from "drizzle-kit";

/** drizzle-kit משווה את הסכמה לקבצי ההגירה ומייצר הגירה חדשה ב-drizzle/. */
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/features/*/db/*.schema.ts",
  out: "./drizzle",
});
