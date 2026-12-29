import type { AreaVisitorForecast } from "../../../../domain/area-visitor-forecast/area-visitor-forecast";
const publishers = [
  "白馬エリアの月次公表資料",
  "日本政府観光局",
  "観光庁",
  "気象庁",
  "群馬県",
];
export function SourcesSection({ data }: { data: AreaVisitorForecast }) {
  const first = data.history[0]?.season ?? "";
  const last = data.history[data.history.length - 1]?.season ?? "";
  return (
    <section className="rounded-lg border border-[#BDBFC3] bg-white p-4 shadow-sm">
      <h3 className="mb-3 font-serif text-base font-bold">出典</h3>
      <ul className="grid gap-1 text-sm">
        {publishers.map((publisher) => (
          <li key={publisher}>{publisher}</li>
        ))}
      </ul>
      <p className="mt-3 text-sm">
        <span className="text-[#565960]">データ期間</span> {first}
        {first && last ? "〜" : ""}
        {last}
      </p>
    </section>
  );
}
