import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/** בפיתוח, Vite מעביר לשרת (פורט 3000) כל מה שאינו האתר עצמו. */
const server = "http://localhost:3000";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": server,
      "/auth": server,
      "/signin-google": server,
    },
  },
});
