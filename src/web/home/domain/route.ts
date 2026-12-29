import { APP_BASE_PATH } from "../../../shared/app-path";
import {
  defaultPeriodDays,
  defaultScreenKey,
  periodOptions,
  type PeriodDays,
  type ScreenKey,
} from "./screens";

export type ScreenRoute = {
  screen: ScreenKey;
  facilityId: string | null;
  periodDays: PeriodDays;
  tenantId: string | null;
};

const screenKeys: readonly ScreenKey[] = [
  "facility-comparison",
  "daily-sales-weather",
  "advance-ticket-lead-time",
  "ai-sales-forecast",
  "ad-site-access",
  "hakuba-snow-tourism",
  "sales-registration",
  "advance-ticket-input",
  "ad-site-access-input",
  "facility-registration",
  "settings",
  "settings/facilities",
  "settings/accounts",
  "settings/roles",
  "settings/tenants",
];

function isScreenKey(value: string): value is ScreenKey {
  return screenKeys.includes(value as ScreenKey);
}

function parsePeriod(value: string | null): PeriodDays {
  const parsed = Number(value);
  return periodOptions.includes(parsed as PeriodDays)
    ? (parsed as PeriodDays)
    : defaultPeriodDays;
}

export function parseScreenRoute(pathname: string, search: string): ScreenRoute {
  const path = pathname.startsWith(`${APP_BASE_PATH}/`)
    ? pathname.slice(APP_BASE_PATH.length + 1)
    : pathname === APP_BASE_PATH
      ? ""
      : pathname.replace(/^\/+/, "");
  const query = new URLSearchParams(search);
  return {
    screen: isScreenKey(path) ? path : defaultScreenKey,
    facilityId: query.get("facility"),
    periodDays: parsePeriod(query.get("period")),
    tenantId: query.get("tenant"),
  };
}

export function buildScreenUrl(route: ScreenRoute): string {
  const query = new URLSearchParams();
  if (route.facilityId !== null) query.set("facility", route.facilityId);
  if (route.periodDays !== defaultPeriodDays) query.set("period", String(route.periodDays));
  if (route.tenantId !== null) query.set("tenant", route.tenantId);
  const queryString = query.toString();
  return `${APP_BASE_PATH}/${route.screen}${queryString === "" ? "" : `?${queryString}`}`;
}
