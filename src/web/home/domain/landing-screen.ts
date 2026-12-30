import type { ScreenKey } from "./screens";

export type SalesRegistrationStatus = "loading" | "registered" | "none" | "unknown";

export function salesRegistrationStatus(
  facilityRecordCounts: readonly (number | null)[],
): SalesRegistrationStatus {
  if (facilityRecordCounts.some((count) => count !== null && count > 0)) return "registered";
  if (facilityRecordCounts.length === 0 || facilityRecordCounts.every((count) => count === 0)) return "none";
  if (facilityRecordCounts.some((count) => count === null)) return "unknown";
  return "none";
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
