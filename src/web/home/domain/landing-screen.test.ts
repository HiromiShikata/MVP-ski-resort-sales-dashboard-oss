import { describe, expect, it } from "vitest";
import {
  landingScreenKey,
  salesRegistrationStatus,
  type SalesRegistrationStatus,
} from "./landing-screen";

describe("landing screen", () => {
  it.each([
    { registered: true, expected: "registered" },
    { registered: false, expected: "none" },
    { registered: null, expected: "unknown" },
  ] as const)("returns $expected for registration status $registered", ({ registered, expected }) => {
    expect(salesRegistrationStatus(registered)).toBe(expected);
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
