export type TenantAssignmentInput = {
  tenantId: string;
  roleId: string;
  facilityIds: string[];
};

export type TenantAssignmentValidation = { kind: "valid"; input: TenantAssignmentInput } | { kind: "invalid"; errors: string[] };

export function validateTenantAssignmentInput(body: unknown): TenantAssignmentValidation {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { kind: "invalid", errors: ["入力が必要です"] };
  const { tenantId, roleId, facilityIds } = body as Record<string, unknown>;
  const tenantIdIsValid = typeof tenantId === "string" && tenantId.trim() !== "";
  const roleIdIsValid = typeof roleId === "string" && roleId.trim() !== "";
  const facilityIdsAreValid = Array.isArray(facilityIds) && facilityIds.every((id) => typeof id === "string");
  const errors = [
    ...(tenantIdIsValid ? [] : ["テナントを指定してください"]),
    ...(roleIdIsValid ? [] : ["ロールを指定してください"]),
    ...(facilityIdsAreValid ? [] : ["施設を指定してください"]),
  ];
  if (!tenantIdIsValid || !roleIdIsValid || !facilityIdsAreValid) return { kind: "invalid", errors };
  return { kind: "valid", input: { tenantId, roleId, facilityIds: [...new Set(facilityIds)] } };
}
