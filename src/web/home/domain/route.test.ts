import { describe, expect, it } from "vitest";
import { APP_BASE_PATH } from "../../../shared/app-path";
import { buildScreenUrl, parseScreenRoute } from "./route";
import type { ScreenRoute } from "./route";

describe("screen route state", () => {
  it.each([
    ["facility-comparison", "facility-1", 7, null],
    ["daily-sales-weather", "facility-2", 30, null],
    ["advance-ticket-lead-time", null, 90, null],
    ["ai-sales-forecast", "facility-1", 7, "tenant-1"],
    ["ad-site-access", "facility-1", 30, null],
    ["sales-registration", "facility-1", 7, null],
    ["advance-ticket-input", "facility-1", 7, null],
    ["ad-site-access-input", "facility-1", 7, null],
    ["facility-registration", null, 7, null],
    ["settings", null, 7, null],
    ["settings/facilities", null, 7, null],
    ["settings/accounts", null, 7, "tenant-1"],
    ["settings/roles", null, 7, "tenant-1"],
    ["settings/tenants", null, 7, "tenant-1"],
  ] as const)("round-trips %s", (screen, facilityId, periodDays, tenantId) => {
    const route: ScreenRoute = { screen, facilityId, periodDays, tenantId };
    const url = buildScreenUrl(route);
    const parsedUrl = new URL(url, "https://example.test");
    expect(parseScreenRoute(parsedUrl.pathname, parsedUrl.search)).toEqual(route);
  });

  it("uses the default screen for an unknown path without dropping valid query state", () => {
    expect(parseScreenRoute(`${APP_BASE_PATH}/unknown`, "?facility=f-1&period=30&tenant=t-1")).toEqual({
      screen: "facility-comparison",
      facilityId: "f-1",
      periodDays: 30,
      tenantId: "t-1",
    });
  });
});
