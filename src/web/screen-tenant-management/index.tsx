import { TenantManagementView } from "./adapter/presentation/TenantManagementView";
import { useTenantManagement } from "./adapter/repository/useTenantManagement";
export function TenantManagementPage({
  enabled = true,
}: {
  enabled?: boolean;
}) {
  return <TenantManagementView {...useTenantManagement(enabled)} />;
}
export default TenantManagementPage;
