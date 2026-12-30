import { defineConfig } from "@playwright/test";

const stateDirectory = process.env.E2E_STATE_DIR ?? "";
const wranglerConfig = process.env.E2E_WRANGLER_CONFIG ?? "";
if (stateDirectory === "" || wranglerConfig === "") {
  throw new Error("E2E_STATE_DIR and E2E_WRANGLER_CONFIG are required; run the suite with `npm run e2e`, which seeds the local D1 state first.");
}

const flagOnPort = 18787;
const flagOffPort = 18788;
const screensReleasedPort = 18789;
const registrationGuidanceReleasedPort = 18790;
const desktopViewport = { width: 1280, height: 800 };
const phoneViewport = { width: 390, height: 844 };

type ScreenReleaseValue = "true" | "false";

const screensNotReleased = {
  SEASON_PASS_SALES_PLAN_RELEASED: "false" as const,
  AREA_VISITOR_FORECAST_RELEASED: "false" as const,
  REGISTRATION_GUIDANCE_RELEASED: "false" as const,
};

function localWorker(port: number, prototypeEnabled: "true" | "false", screenReleaseVars: Record<string, ScreenReleaseValue>): string {
  const releaseArgs = Object.entries(screenReleaseVars)
    .map(([name, value]) => `--var ${name}:${value}`)
    .join(" ");
  return `node_modules/.bin/wrangler dev -c ${wranglerConfig} --local --ip 127.0.0.1 --port ${port} --persist-to ${stateDirectory} --var PROTOTYPE_ENABLED:${prototypeEnabled} ${releaseArgs}`.trimEnd();
}

export default defineConfig({
  testDir: "e2e",
  testMatch: /.*\.spec\.ts/,
  workers: 1,
  fullyParallel: false,
  reporter: "list",
  use: { trace: "retain-on-failure" },
  webServer: [
    { command: localWorker(flagOnPort, "true", screensNotReleased), port: flagOnPort, reuseExistingServer: false },
    { command: localWorker(flagOffPort, "false", screensNotReleased), port: flagOffPort, reuseExistingServer: false },
    {
      command: localWorker(screensReleasedPort, "true", {
        SEASON_PASS_SALES_PLAN_RELEASED: "true",
        AREA_VISITOR_FORECAST_RELEASED: "true",
        REGISTRATION_GUIDANCE_RELEASED: "false",
      }),
      port: screensReleasedPort,
      reuseExistingServer: false,
    },
    {
      command: localWorker(registrationGuidanceReleasedPort, "true", {
        SEASON_PASS_SALES_PLAN_RELEASED: "true",
        AREA_VISITOR_FORECAST_RELEASED: "true",
        REGISTRATION_GUIDANCE_RELEASED: "true",
      }),
      port: registrationGuidanceReleasedPort,
      reuseExistingServer: false,
    },
  ],
  projects: [
    {
      name: "flag-on-desktop",
      testMatch: /flag-on(-layout|-screens-off)?\.spec\.ts/,
      use: { baseURL: `http://127.0.0.1:${flagOnPort}`, viewport: desktopViewport },
    },
    {
      name: "flag-on-phone",
      testMatch: /flag-on(-layout|-screens-off)?\.spec\.ts/,
      use: { baseURL: `http://127.0.0.1:${flagOnPort}`, viewport: phoneViewport },
    },
    {
      name: "flag-off",
      testMatch: /flag-off\.spec\.ts/,
      use: { baseURL: `http://127.0.0.1:${flagOffPort}`, viewport: desktopViewport },
    },
    {
      name: "screens-released-desktop",
      testMatch: /(season-pass-sales-plan|area-visitor-forecast)\.spec\.ts/,
      use: { baseURL: `http://127.0.0.1:${screensReleasedPort}`, viewport: desktopViewport },
    },
    {
      name: "screens-released-phone",
      testMatch: /(season-pass-sales-plan|area-visitor-forecast)\.spec\.ts/,
      use: { baseURL: `http://127.0.0.1:${screensReleasedPort}`, viewport: phoneViewport },
    },
    {
      name: "registration-guidance-on",
      testMatch: /registration-guidance\.spec\.ts/,
      use: { baseURL: `http://127.0.0.1:${registrationGuidanceReleasedPort}`, viewport: desktopViewport },
    },
    {
      name: "registration-guidance-off",
      testMatch: /registration-guidance\.spec\.ts/,
      use: { baseURL: `http://127.0.0.1:${flagOffPort}`, viewport: desktopViewport },
    },
  ],
});
