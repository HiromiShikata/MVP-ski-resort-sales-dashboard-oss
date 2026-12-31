import { configDefaults, defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { APP_BASE_PATH } from "./src/shared/app-path.js";

const domTestPattern = "src/**/*.dom.test.{ts,tsx}";

export default defineConfig({
  base: `${APP_BASE_PATH}/`,
  plugins: [react(), tailwindcss()],
  assetsInclude: ["**/fixtures/*.html"],
  build: { outDir: `dist${APP_BASE_PATH}`, emptyOutDir: true },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts"],
          exclude: [...configDefaults.exclude, domTestPattern],
        },
      },
      {
        extends: true,
        test: {
          name: "jsdom",
          environment: "jsdom",
          include: [domTestPattern],
        },
      },
    ],
  },
});
