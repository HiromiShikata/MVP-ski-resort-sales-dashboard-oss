import { describe, expect, it } from "vitest";
import {
  isApiPathReleased,
  isScreenReleased,
  readScreenReleaseSettings,
  releasedScreenKeys,
  screensNotReleased,
  type ScreenReleaseSettings,
} from "./screen-release";

const bothReleased: ScreenReleaseSettings = {
  "season-pass-sales-plan": true,
  "area-visitor-forecast": true,
};

describe("screen release switches", () => {
  it("reads only the value true as released, so the production default stays off", () => {
    const cases: { variables: Parameters<typeof readScreenReleaseSettings>[0]; settings: ScreenReleaseSettings }[] = [
      { variables: {}, settings: screensNotReleased },
      { variables: { SEASON_PASS_SALES_PLAN_RELEASED: "false", AREA_VISITOR_FORECAST_RELEASED: "false" }, settings: screensNotReleased },
      { variables: { AREA_VISITOR_FORECAST_RELEASED: "false", REGISTRATION_GUIDANCE_RELEASED: "true" } as Parameters<typeof readScreenReleaseSettings>[0], settings: { ...screensNotReleased, registrationGuidanceReleased: true } },
      { variables: { SEASON_PASS_SALES_PLAN_RELEASED: "TRUE" }, settings: screensNotReleased },
      { variables: { SEASON_PASS_SALES_PLAN_RELEASED: "true" }, settings: { "season-pass-sales-plan": true, "area-visitor-forecast": false } },
      { variables: { AREA_VISITOR_FORECAST_RELEASED: "true" }, settings: { "season-pass-sales-plan": false, "area-visitor-forecast": true } },
      { variables: { SEASON_PASS_SALES_PLAN_RELEASED: "true", AREA_VISITOR_FORECAST_RELEASED: "true" }, settings: bothReleased },
    ];
    for (const { variables, settings } of cases) {
      expect(readScreenReleaseSettings(variables)).toEqual(settings);
    }
  });

  it("lists released keys and answers whether a screen key is released", () => {
    expect(releasedScreenKeys(screensNotReleased)).toEqual([]);
    expect(releasedScreenKeys(bothReleased)).toEqual(["season-pass-sales-plan", "area-visitor-forecast"]);
    expect(isScreenReleased(screensNotReleased, "area-visitor-forecast")).toBe(false);
    expect(isScreenReleased(bothReleased, "area-visitor-forecast")).toBe(true);
    expect(isScreenReleased(bothReleased, "facility-comparison")).toBe(false);
  });

  it("gates the API paths of the two screens and leaves every other path open", () => {
    const cases: { path: string; settings: ScreenReleaseSettings; released: boolean }[] = [
      { path: "/api/area-visitor-forecast", settings: screensNotReleased, released: false },
      { path: "/api/area-visitor-forecast", settings: bothReleased, released: true },
      { path: "/api/market-ticket-price", settings: screensNotReleased, released: false },
      { path: "/api/market-ticket-price", settings: bothReleased, released: true },
      { path: "/api/ticket-tier-sales", settings: screensNotReleased, released: false },
      { path: "/api/ticket-tier-sales/csv", settings: screensNotReleased, released: false },
      { path: "/api/ticket-tier-sales/csv", settings: bothReleased, released: true },
      { path: "/api/sales-registration-status", settings: screensNotReleased, released: false },
      { path: "/api/sales-registration-status", settings: bothReleased, released: true },
      { path: "/api/facilities", settings: screensNotReleased, released: true },
      { path: "/api/auth/session", settings: screensNotReleased, released: true },
    ];
    for (const { path, settings, released } of cases) {
      expect(isApiPathReleased(path, settings), `${path} ${JSON.stringify(settings)}`).toBe(released);
    }
  });
});
