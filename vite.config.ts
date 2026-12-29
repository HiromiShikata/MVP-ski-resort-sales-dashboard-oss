import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { APP_BASE_PATH } from "./src/shared/app-path";

export default defineConfig(({ mode }) => ({
  define: { __SAAS_BUILD__: mode === "saas" },
  base: mode === "saas" ? "/" : `${APP_BASE_PATH}/`,
  plugins: [react()],
  build: { outDir: mode === "saas" ? "dist" : `dist${APP_BASE_PATH}`, emptyOutDir: true },
  test: { environment: "node", include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts"], environmentMatchGlobs: [["src/**/*.dom.test.{ts,tsx}", "jsdom"]] },
}));
