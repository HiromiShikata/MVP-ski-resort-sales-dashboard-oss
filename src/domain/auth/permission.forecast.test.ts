import { describe, expect, it } from "vitest";
import { areas, isPermitted, type Area, type Role } from "./permission";

const role = (kind: Role["kind"], permissions: Role["permissions"] = []): Role => ({
  id: "role",
  name: "role",
  kind,
  facilityScope: "assigned",
  permissions,
});

describe("forecast screen permissions", () => {
  it("registers both forecast areas", () => {
    expect(areas).toEqual(expect.arrayContaining(["season-pass-sales-plan", "area-visitor-forecast"]));
  });

  it.each([
    ["owner", role("owner"), "season-pass-sales-plan", "read", true],
    ["owner", role("owner"), "area-visitor-forecast", "read", true],
    ["custom without grant", role("custom"), "season-pass-sales-plan", "read", false],
    ["custom read grant", role("custom", [{ area: "area-visitor-forecast", operation: "read" }]), "area-visitor-forecast", "read", true],
    ["custom write grant satisfies read", role("custom", [{ area: "season-pass-sales-plan", operation: "write" }]), "season-pass-sales-plan", "read", true],
    ["custom read grant does not satisfy write", role("custom", [{ area: "season-pass-sales-plan", operation: "read" }]), "season-pass-sales-plan", "write", false],
  ])("returns %s permission result", (_name, testRole, area, operation, expected) => {
    expect(isPermitted(testRole, area as Area, operation as "read" | "write")).toBe(expected);
  });
});
