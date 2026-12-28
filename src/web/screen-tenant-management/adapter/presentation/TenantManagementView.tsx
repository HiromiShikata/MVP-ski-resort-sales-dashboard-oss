import { useState } from "react";
export type ManagedTenant = { id: string; name: string };
export type TenantManagementViewModel = {
  tenants: ManagedTenant[];
  loading: boolean;
  error: string | null;
  create: (name: string) => Promise<boolean>;
};
export type TenantManagementViewProps = Partial<TenantManagementViewModel> & {
  view?: unknown;
};
export function TenantManagementView({
  tenants = [],
  loading = false,
  error = null,
  create = async () => false,
}: TenantManagementViewProps) {
  const [name, setName] = useState("");
  return (
    <section className="grid min-w-0 gap-5 text-[#1B2A41]">
      <h2 className="text-2xl font-bold">テナント</h2>
      {error && (
        <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="rounded-lg border bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-lg font-semibold">テナントを追加</h3>
        <form
          className="flex flex-wrap gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void create(name).then((ok) => {
              if (ok) setName("");
            });
          }}
        >
          <input
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="テナント名"
            className="h-10 min-w-0 flex-1 rounded-md border px-3"
          />
          <button
            type="submit"
            className="h-10 rounded-md bg-[#2F5E9E] px-4 text-sm font-semibold text-white"
          >
            追加
          </button>
        </form>
      </div>
      <div className="overflow-x-auto rounded-lg border bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-lg font-semibold">テナント一覧</h3>
        <table className="w-full whitespace-nowrap text-left text-sm">
          <thead>
            <tr className="border-b text-gray-600">
              <th className="py-2">テナント名</th>
              <th>ID</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={2} className="py-5 text-center">
                  読み込み中
                </td>
              </tr>
            ) : tenants.length === 0 ? (
              <tr>
                <td colSpan={2} className="py-5 text-center text-gray-500">
                  データがありません
                </td>
              </tr>
            ) : (
              tenants.map((tenant) => (
                <tr key={tenant.id} className="border-b">
                  <td className="py-2">{tenant.name}</td>
                  <td>{tenant.id}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
