import { useEffect, useState } from "react";
import { APP_BASE_PATH } from "../../shared/app-path";
import { RoleManagementView } from "./adapter/presentation/RoleManagementView";
import { useRoleManagement } from "./adapter/repository/useRoleManagement";
import type { ReleasableScreenKey } from "../../domain/screen-release/screen-release";
export function RoleManagementPage({
  tenantId,
  tenants,
  onTenantChange,
  releasedScreens,
}: {
  tenantId: string | null;
  tenants?: readonly { id: string; name: string }[];
  onTenantChange?: (tenantId: string) => void;
  releasedScreens?: readonly ReleasableScreenKey[];
}) {
  const state = useRoleManagement(tenantId);
  return (
    <>
      {tenants && tenants.length > 0 && (
        <select
          aria-label="テナント"
          value={tenantId ?? ""}
          onChange={(event) => onTenantChange?.(event.target.value)}
          className="mb-4 rounded-md border bg-white px-3 py-2"
        >
          {tenants.map((tenant) => (
            <option key={tenant.id} value={tenant.id}>
              {tenant.name}
            </option>
          ))}
        </select>
      )}
      <RoleManagementView
        {...state}
        onUpdate={state.update}
        onRemove={state.remove}
        onCreate={state.create}
        releasedScreens={releasedScreens}
      />
    </>
  );
}
export default function RoleManagementScreen({
  tenantId,
  tenants,
  onTenantChange,
  releasedScreens,
}: {
  tenantId?: string | null;
  tenants?: readonly { id: string; name: string }[];
  onTenantChange?: (tenantId: string) => void;
  releasedScreens?: readonly ReleasableScreenKey[];
}) {
  const [loadedTenants, setLoadedTenants] = useState<
    readonly { id: string; name: string }[]
  >([]);
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(
    tenantId ?? null,
  );
  const [trackedTenantId, setTrackedTenantId] = useState(tenantId ?? null);
  if (trackedTenantId !== (tenantId ?? null)) {
    setTrackedTenantId(tenantId ?? null);
    setSelectedTenantId(tenantId ?? null);
  }
  useEffect(() => {
    if (
      (tenantId !== null && tenantId !== undefined) ||
      (tenants && tenants.length > 0)
    )
      return;
    let active = true;
    fetch(`${APP_BASE_PATH}/api/tenants`, { credentials: "same-origin" })
      .then(
        (response) =>
          response.json() as Promise<{
            tenants?: { id: string; name: string }[];
          }>,
      )
      .then((body) => {
        if (!active) return;
        const nextTenants = Array.isArray(body.tenants) ? body.tenants : [];
        setLoadedTenants(nextTenants);
        setSelectedTenantId((current) => current ?? nextTenants[0]?.id ?? null);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [tenantId, tenants]);
  const availableTenants =
    tenants && tenants.length > 0 ? tenants : loadedTenants;
  return (
    <RoleManagementPage
      tenantId={selectedTenantId}
      tenants={availableTenants}
      onTenantChange={(nextTenantId) => {
        setSelectedTenantId(nextTenantId);
        onTenantChange?.(nextTenantId);
      }}
      releasedScreens={releasedScreens}
    />
  );
}
