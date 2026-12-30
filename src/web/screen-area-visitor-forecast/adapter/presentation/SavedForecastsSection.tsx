import type { AreaVisitorForecast } from "../../../../domain/area-visitor-forecast/area-visitor-forecast";
import { formatSavedAtJapanTime } from "./format-saved-at-japan-time";

const areaLabels: Record<string, string> = {
  hakuba_four_facilities: "白馬エリア 4施設合計",
  gunma_four_districts: "群馬県 4地区合計",
};
const unitText: Record<string, string> = {
  thousand_visitors_per_month: "千人/月",
  visitors_per_day: "人/日",
};
const areaText = (area: string) =>
  areaLabels[area] ?? (/[A-Za-z_]/.test(area) ? "" : area);
const groupNames: Record<string, string> = {
  hakuba_four_facilities: "白馬エリア",
  gunma_four_districts: "群馬県",
};
const groupOrder = ["hakuba_four_facilities", "gunma_four_districts"];

export function SavedForecastsSection({ data }: { data: AreaVisitorForecast }) {
  const groupedForecasts = data.savedForecasts.reduce((groups, row) => {
    const forecasts = groups.get(row.area) ?? [];
    forecasts.push(row);
    groups.set(row.area, forecasts);
    return groups;
  }, new Map<string, AreaVisitorForecast["savedForecasts"]>());
  const sortedGroups = [...groupedForecasts.entries()].sort(
    ([firstArea], [secondArea]) => {
      const firstOrder = groupOrder.indexOf(firstArea);
      const secondOrder = groupOrder.indexOf(secondArea);
      if (firstOrder !== -1 || secondOrder !== -1) {
        return (firstOrder === -1 ? groupOrder.length : firstOrder) -
          (secondOrder === -1 ? groupOrder.length : secondOrder);
      }
      return areaText(firstArea).localeCompare(areaText(secondArea), "ja-JP");
    },
  );

  return (
    <section className="rounded-lg border border-[#BDBFC3] bg-white p-4 shadow-sm">
      <h3 className="mb-3 font-serif text-base font-bold">保存した予測</h3>
      <div className="overflow-x-auto">
        {sortedGroups.map(([area, rows], groupIndex) => (
          <div key={area} className={groupIndex === 0 ? "" : "mt-4"}>
            {groupNames[area] && (
              <h4 className="mb-2 text-sm font-semibold">{groupNames[area]}</h4>
            )}
            {groupNames[area] && area === "gunma_four_districts" && (
              <p className="mb-2 text-sm text-slate-600">
                別の地域で、予測が実績とどれだけ近いかを確かめるためのものです。
              </p>
            )}
            <table className="min-w-max w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left">
                  <th className="whitespace-nowrap p-2">予測の名前</th>
                  <th className="whitespace-nowrap p-2">対象期間</th>
                  <th className="p-2">単位</th>
                  <th className="p-2">予測値</th>
                  <th className="whitespace-nowrap p-2">保存日時</th>
                  <th className="p-2">実績</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={`${row.key}-${row.savedAt}`}
                    className="border-b border-slate-100"
                  >
                    <th className="whitespace-nowrap p-2 text-left font-medium">
                      {areaText(row.area)}
                    </th>
                    <td className="whitespace-nowrap p-2">{row.period}</td>
                    <td className="p-2">{unitText[row.unit] ?? ""}</td>
                    <td className="p-2">{row.forecast.toLocaleString("ja-JP")}</td>
                    <td className="whitespace-nowrap p-2">{formatSavedAtJapanTime(row.savedAt)}</td>
                    <td className="p-2">
                      {row.actual === null
                        ? ""
                        : row.actual.toLocaleString("ja-JP")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </section>
  );
}
