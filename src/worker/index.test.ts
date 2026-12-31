import { describe, expect, it } from "vitest";
import { APP_BASE_PATH } from "../shared/app-path";
import worker, { type Env } from "./index";

class FakeAssets {
  readonly requestedPaths: string[] = [];
  async fetch(request: Request): Promise<Response> {
    const pathname = new URL(request.url).pathname;
    this.requestedPaths.push(pathname);
    return new Response(`asset:${pathname}`, { status: 200 });
  }
}

class FakeDatabase {
  prepare() {
    return {
      bind() {
        return this;
      },
      first: async () => null,
      run: async () => ({ success: true }),
    };
  }
}

function buildEnv(assets: FakeAssets, vars: { PROTOTYPE_ENABLED?: string }): Env {
  return {
    DB: new FakeDatabase() as unknown as D1Database,
    ASSETS: assets as unknown as Fetcher,
    ...vars,
  };
}

const disabledFlagValues: (string | undefined)[] = [undefined, "", "false", "TRUE", "1", " true", "true "];

const disabledRequests = [
  { name: "the UUID app root", path: `${APP_BASE_PATH}/` },
  { name: "the bare UUID path", path: APP_BASE_PATH },
  { name: "the session API under the UUID path", path: `${APP_BASE_PATH}/api/auth/session` },
  { name: "an unknown API path under the UUID path", path: `${APP_BASE_PATH}/api/auth/unknown` },
  { name: "a static asset under the UUID path", path: `${APP_BASE_PATH}/assets/index-abc.js` },
  { name: "a path outside the UUID path", path: "/" },
];

const disabledCases = disabledFlagValues.flatMap((value) =>
  disabledRequests.map((request) => ({
    name: `PROTOTYPE_ENABLED=${JSON.stringify(value)} returns 404 for ${request.name}`,
    value,
    path: request.path,
  })),
);

const cases = [
  {
    name: "outside the app path returns 404 without touching assets",
    method: "GET",
    path: "/",
    status: 404,
    assetPath: null,
  },
  {
    name: "api path without the app prefix returns 404",
    method: "GET",
    path: "/api/auth/session",
    status: 404,
    assetPath: null,
  },
  {
    name: "a sibling path that only shares the prefix text returns 404",
    method: "GET",
    path: `${APP_BASE_PATH}x/`,
    status: 404,
    assetPath: null,
  },
  {
    name: "the bare app prefix redirects to the trailing-slash form",
    method: "GET",
    path: APP_BASE_PATH,
    status: 308,
    location: `${APP_BASE_PATH}`,
    assetPath: null,
  },
  {
    name: "the app root serves the index asset under the prefix",
    method: "GET",
    path: `${APP_BASE_PATH}/`,
    status: 200,
    assetPath: `${APP_BASE_PATH}/index.html`,
  },
  ...[
    "facility-comparison",
    "daily-sales-weather",
    "advance-ticket-lead-time",
    "ai-sales-forecast",
    "ad-site-access",
    "sales-registration",
    "advance-ticket-input",
    "ad-site-access-input",
    "settings",
    "settings/facilities",
    "settings/accounts",
    "settings/roles",
    "settings/tenants",
  ].map((screen) => ({
    name: `${screen} serves the SPA index asset`,
    method: "GET",
    path: `${APP_BASE_PATH}/${screen}`,
    status: 200,
    assetPath: `${APP_BASE_PATH}/index.html`,
  })),
  {
    name: "a nested static path is served from assets under the prefix",
    method: "GET",
    path: `${APP_BASE_PATH}/assets/index-abc.js`,
    status: 200,
    assetPath: `${APP_BASE_PATH}/assets/index-abc.js`,
  },
  {
    name: "a Storybook trailing-slash path serves its index asset",
    method: "GET",
    path: `${APP_BASE_PATH}/storybook/`,
    status: 200,
    assetPath: `${APP_BASE_PATH}/storybook/index.html`,
  },
  {
    name: "a nested Storybook trailing-slash path serves its index asset",
    method: "GET",
    path: `${APP_BASE_PATH}/storybook/some/`,
    status: 200,
    assetPath: `${APP_BASE_PATH}/storybook/some/index.html`,
  },
  {
    name: "a Storybook iframe asset path passes through unchanged",
    method: "GET",
    path: `${APP_BASE_PATH}/storybook/iframe.html`,
    status: 200,
    assetPath: `${APP_BASE_PATH}/storybook/iframe.html`,
  },
  {
    name: "an unknown api path under the prefix returns the JSON 404 and skips assets",
    method: "GET",
    path: `${APP_BASE_PATH}/api/auth/unknown`,
    status: 404,
    assetPath: null,
  },
  {
    name: "the session endpoint under the prefix is routed to the api",
    method: "GET",
    path: `${APP_BASE_PATH}/api/auth/session`,
    status: 401,
    assetPath: null,
  },
];

describe("worker fetch routing with PROTOTYPE_ENABLED=true", () => {
  it.each(cases)("$name", async ({ method, path, status, location, assetPath }) => {
    const assets = new FakeAssets();
    const response = await worker.fetch(
      new Request(`https://example.test${path}`, { method }),
      buildEnv(assets, { PROTOTYPE_ENABLED: "true" }),
    );
    expect(response.status).toBe(status);
    if (location !== undefined) {
      expect(response.headers.get("Location")).toBe(`https://example.test${location}/`);
    }
    expect(assets.requestedPaths).toEqual(assetPath === null ? [] : [assetPath]);
  });
});

describe("worker fetch routing with the prototype flag not enabled", () => {
  it.each(disabledCases)("$name", async ({ value, path }) => {
    const assets = new FakeAssets();
    const response = await worker.fetch(
      new Request(`https://example.test${path}`, { method: "GET" }),
      buildEnv(assets, { PROTOTYPE_ENABLED: value }),
    );
    expect(response.status).toBe(404);
    expect(response.headers.get("Location")).toBeNull();
    expect(assets.requestedPaths).toEqual([]);
  });
});

describe("sales registration status release gate", () => {
  it("returns 404 without requesting the status when the season-pass screen is not released", async () => {
    const assets = new FakeAssets();
    const response = await worker.fetch(
      new Request(`https://example.test${APP_BASE_PATH}/api/sales-registration-status`, { method: "GET" }),
      buildEnv(assets, { PROTOTYPE_ENABLED: "true" }),
    );

    expect(response.status).toBe(404);
    expect(assets.requestedPaths).toEqual([]);
  });

  it("routes the status endpoint when the season-pass screen is released", async () => {
    const assets = new FakeAssets();
    const response = await worker.fetch(
      new Request(`https://example.test${APP_BASE_PATH}/api/sales-registration-status`, { method: "GET" }),
      { ...buildEnv(assets, { PROTOTYPE_ENABLED: "true" }), SEASON_PASS_SALES_PLAN_RELEASED: "true" },
    );

    expect(response.status).toBe(401);
    expect(assets.requestedPaths).toEqual([]);
  });

  it("returns 405 for a non-GET status request when the screen is released", async () => {
    const assets = new FakeAssets();
    const response = await worker.fetch(
      new Request(`https://example.test${APP_BASE_PATH}/api/sales-registration-status`, { method: "POST" }),
      { ...buildEnv(assets, { PROTOTYPE_ENABLED: "true" }), SEASON_PASS_SALES_PLAN_RELEASED: "true" },
    );

    expect(response.status).toBe(405);
  });
});
