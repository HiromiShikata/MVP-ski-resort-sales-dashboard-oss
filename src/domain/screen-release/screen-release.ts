export const releasableScreenKeys = [
  "season-pass-sales-plan",
  "area-visitor-forecast",
] as const;

export type ReleasableScreenKey = (typeof releasableScreenKeys)[number];

export type ScreenReleaseSettings = Readonly<Record<ReleasableScreenKey, boolean>> & {
  registrationGuidanceReleased?: boolean;
};

export type ScreenReleaseVariables = {
  SEASON_PASS_SALES_PLAN_RELEASED?: string;
  AREA_VISITOR_FORECAST_RELEASED?: string;
  REGISTRATION_GUIDANCE_RELEASED?: string;
};

export const screensNotReleased: ScreenReleaseSettings = {
  "season-pass-sales-plan": false,
  "area-visitor-forecast": false,
};

export function readScreenReleaseSettings(
  variables: ScreenReleaseVariables,
): ScreenReleaseSettings {
  return {
    "season-pass-sales-plan": variables.SEASON_PASS_SALES_PLAN_RELEASED === "true",
    "area-visitor-forecast": variables.AREA_VISITOR_FORECAST_RELEASED === "true",
    ...(variables.REGISTRATION_GUIDANCE_RELEASED === undefined
      ? {}
      : { registrationGuidanceReleased: variables.REGISTRATION_GUIDANCE_RELEASED === "true" }),
  };
}

export function isReleasableScreenKey(key: string): key is ReleasableScreenKey {
  return (releasableScreenKeys as readonly string[]).includes(key);
}

export function releasedScreenKeys(
  settings: ScreenReleaseSettings,
): ReleasableScreenKey[] {
  return releasableScreenKeys.filter((key) => settings[key]);
}

export function isScreenReleased(
  settings: ScreenReleaseSettings,
  key: string,
): boolean {
  return isReleasableScreenKey(key) && settings[key];
}

export function releaseGatedApiScreen(path: string): ReleasableScreenKey | null {
  if (path === "/api/sales-registration-status") return "season-pass-sales-plan";
  if (path === "/api/market-ticket-price" || path.startsWith("/api/ticket-tier-sales")) {
    return "season-pass-sales-plan";
  }
  if (path === "/api/area-visitor-forecast") return "area-visitor-forecast";
  return null;
}

export function isApiPathReleased(
  path: string,
  settings: ScreenReleaseSettings,
): boolean {
  const screen = releaseGatedApiScreen(path);
  return screen === null || settings[screen];
}
