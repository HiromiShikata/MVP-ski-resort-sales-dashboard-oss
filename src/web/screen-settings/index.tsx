import { SettingsView } from "./adapter/presentation/SettingsView";
import { useEffect, useState } from "react";
import { APP_BASE_PATH } from "../../shared/app-path";
import { isPermitted, type Role } from "../../domain/auth/permission";
import { settingsAreaDefinitions } from "../domain/settings";
import type { SettingsCard } from "../settings-cards";

export default function SettingsScreen({
  role,
  onOpen,
  settingsCards = [],
}: {
  role?: Role;
  settingsCards?: readonly SettingsCard[];
  onOpen?: (
    screen:
      | "settings/facilities"
      | "settings/accounts"
      | "settings/roles"
      | "settings/tenants",
  ) => void;
}) {
  const [counts, setCounts] = useState<Record<string, number | null>>({
    facilities: null as number | null,
    accounts: null as number | null,
    roles: null as number | null,
    tenants: null as number | null,
  });
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [facilitiesResponse, tenantsResponse] = await Promise.all([
          fetch(`${APP_BASE_PATH}/api/facilities`, {
            credentials: "same-origin",
          }),
          fetch(`${APP_BASE_PATH}/api/tenants`, { credentials: "same-origin" }),
        ]);
        const facilitiesBody = (await facilitiesResponse.json()) as {
          facilities?: unknown;
        };
        const tenantsBody = (await tenantsResponse.json()) as {
          tenants?: { id: string }[];
        };
        const tenantId = tenantsBody.tenants?.[0]?.id;
        const query = tenantId
          ? `?tenantId=${encodeURIComponent(tenantId)}`
          : "";
        const [accountsResponse, rolesResponse] = await Promise.all([
          fetch(`${APP_BASE_PATH}/api/accounts${query}`, {
            credentials: "same-origin",
          }),
          fetch(`${APP_BASE_PATH}/api/roles${query}`, {
            credentials: "same-origin",
          }),
        ]);
        const accountsBody = (await accountsResponse.json()) as {
          accounts?: unknown;
        };
        const rolesBody = (await rolesResponse.json()) as { roles?: unknown };
        if (active)
          setCounts({
            facilities: Array.isArray(facilitiesBody.facilities)
              ? facilitiesBody.facilities.length
              : 0,
            accounts: Array.isArray(accountsBody.accounts)
              ? accountsBody.accounts.length
              : 0,
            roles: Array.isArray(rolesBody.roles) ? rolesBody.roles.length : 0,
            tenants: Array.isArray(tenantsBody.tenants) ? tenantsBody.tenants.length : 0,
          });
      } catch {
        return;
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);
  const readableAreas = settingsAreaDefinitions.filter(({ area }) =>
    role ? isPermitted(role, area, "read") : false,
  );
  return (
    <SettingsView
      cards={readableAreas.map(({ cardKey, title, screenKey }) => ({
        key: cardKey,
        title,
        count: counts[cardKey],
        href: screenKey,
        onOpen: () => onOpen?.(screenKey),
      }))}
    >
      {settingsCards.map(({ id, title, Component }) => (
        <section key={id} className="rounded-lg border border-[#D9DEE7] bg-white p-5">
          <h3 className="font-semibold">{title}</h3>
          <Component />
        </section>
      ))}
    </SettingsView>
  );
}
