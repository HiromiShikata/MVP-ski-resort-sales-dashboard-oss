import { isPermitted, type Area, type Role } from "../../../domain/auth/permission";
import { isReleasableScreenKey, type ReleasableScreenKey } from "../../../domain/screen-release/screen-release";
import { settingsAreaDefinitions } from "../../domain/settings";
import type { ScreenKey } from "./screens";

const permissionAreas: Partial<Record<ScreenKey, Area>> = {
  "facility-comparison": "facility-comparison",
  "daily-sales-weather": "daily-sales-weather",
  "advance-ticket-lead-time": "advance-ticket-lead-time",
  "ai-sales-forecast": "ai-sales-forecast",
  "ad-site-access": "ad-site-access",
  "sales-registration": "sales-registration",
  "advance-ticket-input": "advance-ticket-input",
  "ad-site-access-input": "ad-site-access-input",
  "facility-registration": "facility-registration",
  "season-pass-sales-plan": "season-pass-sales-plan",
  "area-visitor-forecast": "area-visitor-forecast",
};

export function permissionAreaOf(key: ScreenKey): Area | null {
  return permissionAreas[key] ?? settingsAreaDefinitions.find((definition) => definition.screenKey === key)?.area ?? null;
}

export function canReadScreen(input: {
  role: Role | undefined;
  releasedScreens: readonly ReleasableScreenKey[] | undefined;
  key: ScreenKey;
}): boolean {
  const { role, releasedScreens, key } = input;
  if (role === undefined) return false;
  if (isReleasableScreenKey(key) && !releasedScreens?.includes(key)) return false;
  if (key === "settings") return settingsAreaDefinitions.some(({ area }) => isPermitted(role, area, "read"));
  const area = permissionAreaOf(key);
  if (area === null) return true;
  return isPermitted(role, area, key.endsWith("input") || key === "sales-registration" || key === "facility-registration" ? "write" : "read");
}
