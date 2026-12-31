import { TenantManagementView } from "./adapter/presentation/TenantManagementView";
import { useTenantManagement } from "./adapter/repository/useTenantManagement";
export function TenantManagementPage({
  enabled = true,
}: {
  enabled?: boolean;
}) {
  const tenantManagement = useTenantManagement(enabled);
  return (
    <TenantManagementView
      tenants={tenantManagement.tenants}
      loading={tenantManagement.loading}
      error={tenantManagement.error}
      create={tenantManagement.create}
    />
  );
}
export default TenantManagementPage;
