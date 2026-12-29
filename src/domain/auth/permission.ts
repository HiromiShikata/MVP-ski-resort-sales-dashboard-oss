export const areas = [
  "daily-sales-weather",
  "ai-sales-forecast",
  "facility-comparison",
  "advance-ticket-lead-time",
  "ad-site-access",
  "sales-registration",
  "advance-ticket-input",
  "ad-site-access-input",
  "facility-registration",
  "account-issuance",
  "permission-management",
  "tenant-management",
  "season-pass-sales-plan",
  "area-visitor-forecast",
] as const;
export type Area = (typeof areas)[number];
export type RoleKind = "super_admin" | "owner" | "custom";
export type FacilityScope = "all" | "assigned";
export type Operation = "read" | "write";
export type Permission = { area: Area; operation: Operation };
export type Role = {
  id: string;
  name: string;
  kind: RoleKind;
  facilityScope: FacilityScope;
  permissions: readonly Permission[];
};

export function isPermitted(
  role: Role,
  area: Area,
  operation: Operation,
): boolean {
  if (role.kind === "super_admin") return true;
  if (role.kind === "owner") return area !== "tenant-management";
  if (area === "tenant-management") return false;
  return role.permissions.some(
    (permission) =>
      permission.area === area &&
      (permission.operation === operation ||
        (operation === "read" && permission.operation === "write")),
  );
}

export function canGrantRole(
  issuer: Role,
  target: Pick<Role, "kind" | "facilityScope" | "permissions">,
): boolean {
  if (target.kind === "super_admin") return false;
  if (issuer.kind === "super_admin" || issuer.kind === "owner")
    return target.kind === "owner" || target.kind === "custom";
  if (target.kind !== "custom") return false;
  if (issuer.facilityScope === "assigned" && target.facilityScope === "all")
    return false;
  return target.permissions.every((permission) =>
    isPermitted(issuer, permission.area, permission.operation),
  );
}

export function canViewAllFacilities(role: Role): boolean {
  return role.facilityScope === "all";
}
