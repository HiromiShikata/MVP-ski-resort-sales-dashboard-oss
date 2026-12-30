import type { ScreenKey } from "./screens";

export type SalesRegistrationStatus = "loading" | "registered" | "none" | "unknown";

export function salesRegistrationStatus(
  registered: boolean | null,
): SalesRegistrationStatus {
  if (registered === null) return "unknown";
  return registered ? "registered" : "none";
}

export function landingScreenKey(input: {
  seasonPassPlanVisible: boolean;
  registration: SalesRegistrationStatus;
}): ScreenKey | null {
  if (!input.seasonPassPlanVisible) return "facility-comparison";
  if (input.registration === "loading") return null;
  if (input.registration === "none") return "season-pass-sales-plan";
  return "facility-comparison";
}
