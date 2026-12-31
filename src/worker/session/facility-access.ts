import { D1UserFacilityAssignmentRepository } from "../../adapter/d1/D1UserFacilityAssignmentRepository";
import type { AuthUser } from "../../domain/auth/login";

/** Roles that see every facility pass; other roles see only the facilities assigned to them. */
export async function canAccessFacility(database: D1Database, user: AuthUser, facilityId: string): Promise<boolean> {
  const facility = await database.prepare("SELECT tenant_id FROM facilities WHERE id = ?").bind(facilityId).first<{ tenant_id: string }>();
  if (facility === null || (user.role.kind !== "super_admin" && facility.tenant_id !== user.tenantId)) return false;
  if (user.role.facilityScope === "all") return true;
  const assigned = await new D1UserFacilityAssignmentRepository(database).findAssignedFacilityIds(user.id);
  return assigned.includes(facilityId);
}
