import { useEffect, useState } from "react";
import { APP_BASE_PATH } from "../../shared/app-path";
import { AccountIssuanceView } from "./adapter/presentation/AccountIssuanceView";
import { useAccountIssuance } from "./adapter/repository/useAccountIssuance";
import { UnassignedAccountsSection } from "./adapter/presentation/UnassignedAccountsSection";
import { useUnassignedAccounts } from "./adapter/repository/useUnassignedAccounts";

const EMPTY_TENANTS: readonly { id: string; name: string }[] = [];

export function AccountIssuancePage({
  tenantId = null,
  tenants = EMPTY_TENANTS,
  onTenantChange,
  registrationGuidanceReleased = false,
}: {
  tenantId?: string | null;
  tenants?: readonly { id: string; name: string }[];
  onTenantChange?: (tenantId: string) => void;
  registrationGuidanceReleased?: boolean;
}) {
  const [loadedTenants, setLoadedTenants] = useState<
    readonly { id: string; name: string }[]
  >([]);
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(
    tenantId,
  );
  const [trackedTenantId, setTrackedTenantId] = useState(tenantId);
  if (trackedTenantId !== tenantId) {
    setTrackedTenantId(tenantId);
    setSelectedTenantId(tenantId);
  }
  useEffect(() => {
    if (tenantId !== null || tenants.length > 0) return;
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
  const availableTenants = tenants.length > 0 ? tenants : loadedTenants;
  const accountIssuance = useAccountIssuance(selectedTenantId);
  const unassignedAccounts = useUnassignedAccounts(selectedTenantId, accountIssuance.reload);
  return (
    <AccountIssuanceView
      accounts={accountIssuance.accounts}
      roles={accountIssuance.roles}
      facilities={accountIssuance.facilities}
      loading={accountIssuance.loading}
      error={accountIssuance.error}
      issued={accountIssuance.issued}
      csvResults={accountIssuance.csvResults}
      issue={accountIssuance.issue}
      importCsv={accountIssuance.importCsv}
      clearIssued={accountIssuance.clearIssued}
      unassignedSection={
        <UnassignedAccountsSection
          accounts={unassignedAccounts.accounts}
          roles={accountIssuance.roles}
          facilities={accountIssuance.facilities}
          onAssign={(input) => void unassignedAccounts.assign(input)}
          error={unassignedAccounts.error}
        />
      }
      tenantId={selectedTenantId}
      tenants={availableTenants}
      onTenantChange={(nextTenantId) => {
        setSelectedTenantId(nextTenantId);
        onTenantChange?.(nextTenantId);
      }}
      registrationGuidanceReleased={registrationGuidanceReleased}
    />
  );
}
export default AccountIssuancePage;
