import { useState } from "react";

export type UnassignedAccount = { id: string; loginId: string; displayName: string };
export type UnassignedAccountAssignment = { userId: string; roleId: string; facilityIds: string[] };
type Role = { id: string; name: string; kind?: string; facilityScope?: "all" | "assigned" };
type Facility = { id: string; name: string };

export type UnassignedAccountsSectionProps = {
  accounts: readonly UnassignedAccount[];
  roles: readonly Role[];
  facilities: readonly Facility[];
  onAssign: (input: UnassignedAccountAssignment) => void;
  error: string | null;
};

export function UnassignedAccountsSection({ accounts, roles, facilities, onAssign, error }: UnassignedAccountsSectionProps) {
  if (accounts.length === 0 && error === null) return null;
  const assignableRoles = roles.filter((role) => role.kind !== "super_admin");
  return (
    <section className="rounded-lg border border-[#E9C46A] bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-lg font-semibold">所属のないアカウント</h2>
      {error !== null && (
        <p role="alert" className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
      <ul className="grid gap-4">
        {accounts.map((account) => (
          <UnassignedAccountRow key={account.id} account={account} roles={assignableRoles} facilities={facilities} onAssign={onAssign} />
        ))}
      </ul>
    </section>
  );
}

function UnassignedAccountRow({
  account,
  roles,
  facilities,
  onAssign,
}: {
  account: UnassignedAccount;
  roles: readonly Role[];
  facilities: readonly Facility[];
  onAssign: (input: UnassignedAccountAssignment) => void;
}) {
  const [roleId, setRoleId] = useState("");
  const [facilityIds, setFacilityIds] = useState<string[]>([]);
  const role = roles.find((item) => item.id === roleId);
  const needsFacilities = role?.facilityScope === "assigned";
  const canAssign = role !== undefined && (!needsFacilities || facilityIds.length > 0);
  return (
    <li className="grid gap-3 rounded-md border border-[#E3E5E8] p-4">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <p className="font-mono text-sm">{account.loginId}</p>
        <p className="text-sm">{account.displayName}</p>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm">
          ロール
          <select
            value={roleId}
            onChange={(event) => {
              setRoleId(event.target.value);
              setFacilityIds([]);
            }}
            className="h-10 min-w-0 rounded-md border px-3"
          >
            <option value="">ロールを選択</option>
            {roles.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={!canAssign}
          onClick={() => {
            if (role === undefined) return;
            onAssign({ userId: account.id, roleId: role.id, facilityIds: needsFacilities ? facilityIds : [] });
          }}
          className="h-10 rounded-md bg-[#2F5E9E] px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          割り当て
        </button>
      </div>
      {needsFacilities && (
        <fieldset className="grid gap-2 text-sm">
          <legend className="mb-1">施設</legend>
          <div className="flex flex-wrap gap-3">
            {facilities.map((facility) => (
              <label key={facility.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={facilityIds.includes(facility.id)}
                  onChange={(event) =>
                    setFacilityIds((current) =>
                      event.target.checked ? [...current, facility.id] : current.filter((id) => id !== facility.id),
                    )
                  }
                />
                {facility.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </li>
  );
}
