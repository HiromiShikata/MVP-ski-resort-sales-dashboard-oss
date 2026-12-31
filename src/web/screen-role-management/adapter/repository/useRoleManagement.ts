import { useCallback, useEffect, useState } from "react";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import type {
  FacilityScope,
  Permission,
  Role,
} from "../../../../domain/auth/permission";
export type RoleManagementState = {
  roles: Role[];
  loading: boolean;
  error: string | null;
  create: (input: {
    name: string;
    facilityScope: FacilityScope;
    permissions: Permission[];
  }) => Promise<boolean>;
  update: (
    roleId: string,
    input: {
      name: string;
      facilityScope: FacilityScope;
      permissions: Permission[];
    },
  ) => Promise<boolean>;
  remove: (roleId: string) => Promise<boolean>;
};
function errorMessage(status: number, code?: string): string {
  if (status === 409 && code === "role_in_use")
    return "使用中のロールは削除できません";
  return "ロールを読み込めませんでした";
}
export function useRoleManagement(
  tenantId: string | null,
): RoleManagementState {
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query =
        tenantId === null ? "" : `?tenantId=${encodeURIComponent(tenantId)}`;
      const response = await fetch(`${APP_BASE_PATH}/api/roles${query}`, {
        credentials: "same-origin",
      });
      if (!response.ok) throw new Error(errorMessage(response.status));
      const body = (await response.json()) as { roles?: Role[] };
      setRoles(Array.isArray(body.roles) ? body.roles : []);
      setError(null);
    } catch {
      setError("ロールを読み込めませんでした");
    } finally {
      setLoading(false);
    }
  }, [tenantId]);
  useEffect(() => {
    void load();
  }, [load]);
  const mutate = async (
    url: string,
    method: string,
    input?: object,
  ): Promise<boolean> => {
    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: input
          ? JSON.stringify({
              ...input,
              ...(tenantId === null ? {} : { tenantId }),
            })
          : undefined,
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as {
          code?: string;
        };
        setError(errorMessage(response.status, body.code));
        return false;
      }
      setError(null);
      await load();
      return true;
    } catch {
      setError("ロールを保存できませんでした");
      return false;
    }
  };
  return {
    roles,
    loading,
    error,
    create: (input) => mutate(`${APP_BASE_PATH}/api/roles`, "POST", input),
    update: (roleId, input) =>
      mutate(
        `${APP_BASE_PATH}/api/roles/${encodeURIComponent(roleId)}`,
        "PUT",
        input,
      ),
    remove: (roleId) =>
      mutate(
        `${APP_BASE_PATH}/api/roles/${encodeURIComponent(roleId)}`,
        "DELETE",
      ),
  };
}
