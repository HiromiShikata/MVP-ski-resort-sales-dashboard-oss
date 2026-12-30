import { describe, expect, it } from "vitest";
import {
  landingScreenKey,
  salesRegistrationStatus,
  type SalesRegistrationStatus,
} from "./landing-screen";

describe("landing screen", () => {
  it.each([
    { facilityRecordCounts: [], expected: "none" },
    { facilityRecordCounts: [0, 0], expected: "none" },
    { facilityRecordCounts: [0, 3], expected: "registered" },
    { facilityRecordCounts: [null, 2], expected: "registered" },
    { facilityRecordCounts: [null, 0], expected: "unknown" },
    { facilityRecordCounts: [null], expected: "unknown" },
    { facilityRecordCounts: [0], expected: "none" },
  ] as const)("returns $expected for facility record counts $facilityRecordCounts", ({ facilityRecordCounts, expected }) => {
    expect(salesRegistrationStatus(facilityRecordCounts)).toBe(expected);
  });

  it.each([
    { seasonPassPlanVisible: false, registration: "loading", expected: "facility-comparison" },
    { seasonPassPlanVisible: false, registration: "registered", expected: "facility-comparison" },
    { seasonPassPlanVisible: false, registration: "none", expected: "facility-comparison" },
    { seasonPassPlanVisible: false, registration: "unknown", expected: "facility-comparison" },
    { seasonPassPlanVisible: true, registration: "loading", expected: null },
    { seasonPassPlanVisible: true, registration: "registered", expected: "facility-comparison" },
    { seasonPassPlanVisible: true, registration: "none", expected: "season-pass-sales-plan" },
    { seasonPassPlanVisible: true, registration: "unknown", expected: "facility-comparison" },
  ] as const)("selects $expected for visibility $seasonPassPlanVisible and registration $registration", ({ seasonPassPlanVisible, registration, expected }) => {
    expect(landingScreenKey({
      seasonPassPlanVisible,
      registration: registration as SalesRegistrationStatus,
    })).toBe(expected);
  });
});
