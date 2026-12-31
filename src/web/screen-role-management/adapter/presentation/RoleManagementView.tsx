import { useState } from "react";
import type {
  Area,
  FacilityScope,
  Permission,
  Role,
} from "../../../../domain/auth/permission";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import type { ReleasableScreenKey } from "../../../../domain/screen-release/screen-release";

export type RoleManagementViewProps = {
  roles?: readonly Role[];
  loading?: boolean;
  error?: string | null;
  onCreate?: (input: {
    name: string;
    facilityScope: FacilityScope;
    permissions: Permission[];
  }) => Promise<boolean> | void;
  onUpdate?: (
    id: string,
    input: {
      name: string;
      facilityScope: FacilityScope;
      permissions: Permission[];
    },
  ) => Promise<boolean> | void;
  onRemove?: (id: string) => Promise<boolean> | void;
  roleNames?: readonly string[];
  view?: unknown;
  releasedScreens?: readonly ReleasableScreenKey[];
};
const rows: readonly {
  area: Area;
  label: string;
  operation: "read" | "write";
}[] = [
  { area: "facility-comparison", label: "施設比較", operation: "read" },
  { area: "daily-sales-weather", label: "日別売上・天気", operation: "read" },
  {
    area: "advance-ticket-lead-time",
    label: "前売り券リードタイム",
    operation: "read",
  },
  { area: "ai-sales-forecast", label: "AI売上予測", operation: "read" },
  { area: "ad-site-access", label: "広告・サイトアクセス", operation: "read" },
  { area: "sales-registration", label: "売上登録", operation: "write" },
  { area: "advance-ticket-input", label: "前売り券入力", operation: "write" },
  {
    area: "ad-site-access-input",
    label: "広告・サイトアクセス入力",
    operation: "write",
  },
  { area: "facility-registration", label: "施設登録", operation: "write" },
  { area: "account-issuance", label: "アカウント発行", operation: "write" },
  { area: "permission-management", label: "権限管理", operation: "write" },
];
export function RoleManagementView({
  roles = [],
  loading = false,
  error = null,
  onCreate,
  onUpdate,
  onRemove,
  roleNames = [],
  releasedScreens = [],
}: RoleManagementViewProps) {
  const [name, setName] = useState("");
  const [scope, setScope] = useState<FacilityScope>("all");
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const releasedRows = [
    ...(releasedScreens.includes("season-pass-sales-plan")
      ? [
          { area: "season-pass-sales-plan" as const, label: "シーズン券・前売り券の販売計画（閲覧）", operation: "read" as const },
          { area: "season-pass-sales-plan" as const, label: "シーズン券・前売り券の販売計画（編集）", operation: "write" as const },
        ]
      : []),
    ...(releasedScreens.includes("area-visitor-forecast")
      ? [
          { area: "area-visitor-forecast" as const, label: "来場者数予測（閲覧）", operation: "read" as const },
          { area: "area-visitor-forecast" as const, label: "来場者数予測（編集）", operation: "write" as const },
        ]
      : []),
  ];
  const allRows = [...rows, ...releasedRows];
  const customRoles = roles.length
    ? roles.filter((role) => role.kind === "custom")
    : roleNames.map((roleName) => ({
        id: roleName,
        name: roleName,
        kind: "custom" as const,
        facilityScope: "assigned" as const,
        permissions: [],
      }));
  const toggle = (area: Area, operation: "read" | "write") =>
    setPermissions((current) =>
      current.some(
        (permission) =>
          permission.area === area && permission.operation === operation,
      )
        ? current.filter(
            (permission) =>
              permission.area !== area || permission.operation !== operation,
          )
        : [...current, { area, operation }],
    );
  const submit = async () => {
    if (
      name.trim() &&
      onCreate &&
      (await onCreate({ name: name.trim(), facilityScope: scope, permissions }))
    ) {
      setName("");
      setPermissions([]);
    }
  };
  return (
    <section className="grid gap-4 text-[#1B2A41]">
      <h2 className="text-xl font-semibold">権限管理</h2>
      {error && (
        <p
          role="alert"
          className="rounded-md bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {loading ? (
        <p className="rounded-lg border bg-white p-6 text-sm">読み込み中…</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#D9DEE7] bg-white">
          <table className="w-full table-fixed text-sm">
            <thead className="bg-[#F6F7F9]">
              <tr>
                <th className="p-3 text-left">画面・権限</th>
                <th className="p-3">Owner</th>
                {customRoles.map((role) => (
                  <th key={role.id} className="p-3">
                    <span className="break-words">{role.name}</span>
                    <div className="text-xs font-normal">
                      {role.facilityScope === "all" ? "全施設" : "割り当て"}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {allRows.map((row, index) => (
                <tr key={`${row.area}-${index}`} className="border-t">
                  <th className="p-3 text-left">{row.label}</th>
                  <td className="p-3 text-center">
                    <input
                      type="checkbox"
                      checked
                      disabled
                      aria-label={`Owner ${row.label}`}
                    />
                  </td>
                  {customRoles.map((role) => {
                    const checked = role.permissions.some(
                      (permission) =>
                        permission.area === row.area &&
                        permission.operation === row.operation,
                    );
                    return (
                      <td key={role.id} className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={checked}
                          aria-label={`${role.name} ${row.label}`}
                          onChange={() =>
                            onUpdate &&
                            void onUpdate(role.id, {
                              name: role.name,
                              facilityScope: role.facilityScope,
                              permissions: checked
                                ? role.permissions.filter(
                                    (permission) =>
                                      permission.area !== row.area ||
                                      permission.operation !== row.operation,
                                  )
                                : [
                                    ...role.permissions,
                                    {
                                      area: row.area,
                                      operation: row.operation,
                                    },
                                  ],
                            })
                          }
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {error === null && !loading && customRoles.length === 0 && (
        <p className="rounded-lg border bg-white p-5 text-sm text-[#565960]">
          ロールがありません
        </p>
      )}
      <div className="rounded-lg border border-[#D9DEE7] bg-white p-5">
        <h3 className="font-semibold">ロールを追加</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
          <Input
            aria-label="ロール名"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="ロール名"
          />
          <select
            aria-label="施設範囲"
            value={scope}
            onChange={(event) => setScope(event.target.value as FacilityScope)}
            className="rounded-md border px-3"
          >
            <option value="all">全施設</option>
            <option value="assigned">割り当て</option>
          </select>
          <Button onClick={() => void submit()} disabled={!name.trim()}>
            追加
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          {allRows.map((row) => (
            <label
              key={`${row.area}-${row.operation}`}
              className="flex items-center gap-1"
            >
              <input
                type="checkbox"
                checked={permissions.some(
                  (permission) =>
                    permission.area === row.area &&
                    permission.operation === row.operation,
                )}
                onChange={() => toggle(row.area, row.operation)}
              />
              {row.label}
            </label>
          ))}
        </div>
      </div>
      {customRoles.map((role) => (
        <div
          key={`actions-${role.id}`}
          className="flex items-center justify-end gap-2"
        >
          <Button
            variant="outline"
            onClick={() =>
              void onUpdate?.(role.id, {
                name: role.name,
                facilityScope: role.facilityScope,
                permissions: [...role.permissions],
              })
            }
          >
            保存
          </Button>
          <Button variant="outline" onClick={() => void onRemove?.(role.id)}>
            削除
          </Button>
        </div>
      ))}
    </section>
  );
}
