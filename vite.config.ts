import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { APP_BASE_PATH } from "./src/shared/app-path";

export default defineConfig({
  base: `${APP_BASE_PATH}/`,
  plugins: [react()],
  assetsInclude: ["**/fixtures/*.html"],
  build: { outDir: `dist${APP_BASE_PATH}`, emptyOutDir: true },
  test: { environment: "node", include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts"], environmentMatchGlobs: [["src/**/*.dom.test.{ts,tsx}", "jsdom"]] },
});
