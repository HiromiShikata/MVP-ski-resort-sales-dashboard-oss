import { Button } from "../../../components/ui/button";
export type SettingsCard = {
  key: string;
  title: string;
  count: number | null;
  href: string;
  onOpen?: () => void;
};
export function SettingsView({
  cards,
  title = "設定",
  children,
  view,
}: {
  cards?: readonly SettingsCard[];
  title?: string;
  children?: React.ReactNode;
  view?: unknown;
}) {
  const visibleCards = cards ?? [
    {
      key: "facilities",
      title: "施設登録",
      count: null,
      href: "settings/facilities",
    },
    {
      key: "accounts",
      title: "アカウント発行",
      count: null,
      href: "settings/accounts",
    },
    { key: "roles", title: "権限管理", count: null, href: "settings/roles" },
    { key: "tenants", title: "テナント", count: null, href: "settings/tenants" },
  ];
  return (
    <section className="grid gap-4 text-[#1B2A41]">
      <h2 className="text-xl font-semibold">{title}</h2>
      {view ? (
        <p className="rounded-lg border bg-white p-6 text-sm text-[#565960]">
          データがありません
        </p>
      ) : visibleCards.length === 0 ? (
        <p className="rounded-lg border bg-white p-6 text-sm text-[#565960]">
          データがありません
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleCards.map((card) => (
            <div
              key={card.key}
              className="rounded-lg border border-[#D9DEE7] bg-white p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-semibold">{card.title}</h3>
                <span className="text-2xl font-bold text-[#2F5E9E]">
                  {card.count ?? "—"}
                </span>
              </div>
              <Button className="mt-5 w-full" onClick={card.onOpen}>
                {"開く"}
              </Button>
            </div>
          ))}
        </div>
      )}
      {children}
    </section>
  );
}
