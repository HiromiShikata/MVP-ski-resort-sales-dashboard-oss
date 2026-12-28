import { describe, expect, it } from "vitest";
import { validateTenantAssignmentInput } from "./tenant-assignment";

describe("validateTenantAssignmentInput", () => {
  it.each([
    { name: "null", value: null, messages: ["入力が必要です"] },
    { name: "missing tenant", value: { roleId: "role", facilityIds: [] }, messages: ["テナントを指定してください"] },
    { name: "tenant is not a string", value: { tenantId: 1, roleId: "role", facilityIds: [] }, messages: ["テナントを指定してください"] },
    { name: "missing role", value: { tenantId: "tenant", facilityIds: [] }, messages: ["ロールを指定してください"] },
    { name: "role is not a string", value: { tenantId: "tenant", roleId: 1, facilityIds: [] }, messages: ["ロールを指定してください"] },
    { name: "missing facilities", value: { tenantId: "tenant", roleId: "role" }, messages: ["施設を指定してください"] },
    { name: "facilities are not an array", value: { tenantId: "tenant", roleId: "role", facilityIds: "facility" }, messages: ["施設を指定してください"] },
    { name: "facility id is not a string", value: { tenantId: "tenant", roleId: "role", facilityIds: [1] }, messages: ["施設を指定してください"] },
  ])("rejects $name", ({ value, messages }) => {
    expect(validateTenantAssignmentInput(value)).toEqual({ kind: "invalid", errors: messages });
  });

  it("accepts an empty facility list", () => {
    expect(validateTenantAssignmentInput({ tenantId: "tenant", roleId: "role", facilityIds: [] })).toEqual({
      kind: "valid",
      input: { tenantId: "tenant", roleId: "role", facilityIds: [] },
    });
  });
});
