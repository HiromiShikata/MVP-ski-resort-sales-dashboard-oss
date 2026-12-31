import { D1FacilityRepository } from "../../adapter/d1/D1FacilityRepository";
import { D1UserFacilityAssignmentRepository } from "../../adapter/d1/D1UserFacilityAssignmentRepository";
import type { AuthUser } from "../../domain/auth/login";
import { canViewAllFacilities } from "../../domain/auth/permission";
import type { Facility } from "../../domain/facility/facility";

export async function findVisibleFacilities(database: D1Database, user: AuthUser): Promise<Facility[]> {
  const facilities = await new D1FacilityRepository(database).findAll();
  const tenantFacilities = user.role.kind === "super_admin" ? facilities : facilities.filter((facility) => facility.tenantId === user.tenantId);
  if (canViewAllFacilities(user.role)) return tenantFacilities;
  const assignedFacilityIds = new Set(await new D1UserFacilityAssignmentRepository(database).findAssignedFacilityIds(user.id));
  return tenantFacilities.filter((facility) => assignedFacilityIds.has(facility.id));
}
