import type { AreaVisitorForecast } from "../../../../domain/area-visitor-forecast/area-visitor-forecast";

export function SourcesSection({ data }: { data: AreaVisitorForecast }) {
  const first = data.history[0]?.season ?? "";
  const last = data.history[data.history.length - 1]?.season ?? "";
  return (
    <section className="rounded-lg border border-[#BDBFC3] bg-white p-4 shadow-sm">
      <h3 className="mb-3 font-serif text-base font-bold">出典</h3>
      <dl className="grid gap-2 text-sm">
        <div>
          <dt className="text-[#565960]">データ期間</dt>
          <dd>
            {first}
            {first && last ? "〜" : ""}
            {last} シーズン
          </dd>
        </div>
        <div>
          <dt className="text-[#565960]">出典の URL</dt>
          <dd>未登録。この画面の数値の出典は確認できた資料がまだありません</dd>
        </div>
      </dl>
    </section>
  );
}
