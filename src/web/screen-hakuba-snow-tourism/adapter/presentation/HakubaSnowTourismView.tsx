import { keepLegendOrder } from "../../../lib/chart-legend";
import { useState } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  BarChart,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/card";
import { hakubaObservationStation, type HakubaObservationMonth } from "../../../../domain/weather/hakuba-observation-monthly";
import type { TourismVisitorRecord } from "../../../../domain/tourism/hakuba-area-tourism-visitors";
import {
  formatWithSymbol,
  jmaSymbolMeaning,
  tourismMunicipalities,
  tourismYearRows,
  type SeasonSummary,
} from "../../domain/hakuba-snow-tourism";

export type HakubaSnowTourismViewProps = {
  seasons: readonly SeasonSummary[];
  observationMonths: readonly HakubaObservationMonth[];
  tourismRecords: readonly TourismVisitorRecord[];
  checkedOn: string;
};

const monthOrder = [12, 1, 2, 3] as const;
const monthLabels: Readonly<Record<number, string>> = { 12: "12月", 1: "1月", 2: "2月", 3: "3月" };
const tourismMonthLabels = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
const symbolsUsed = [")", "]", "///"] as const;

function formatTotal(value: number | null): string {
  return value === null ? "" : value.toLocaleString("ja-JP");
}

export function HakubaSnowTourismView({ seasons, observationMonths, tourismRecords, checkedOn }: HakubaSnowTourismViewProps) {
  const latestSeason = seasons[seasons.length - 1]?.season ?? "";
  const latestYear = Math.max(...tourismRecords.map((record) => record.calendarYear));
  const [selectedSeason, setSelectedSeason] = useState(latestSeason);
  const [selectedYear, setSelectedYear] = useState(String(latestYear));

  const seasonChartRows = seasons.map((season) => ({
    season: season.season,
    totalSnowfall: season.totalSnowfallCentimeters.value,
    maxSnowDepth: season.maxSnowDepthCentimeters.value,
    meanTemperature: season.meanTemperatureCelsius.value,
  }));
  const yearRows = tourismYearRows(tourismRecords);
  const tourismChartRows = yearRows.map((row) => ({
    year: `${row.calendarYear}年`,
    白馬村: row.totals["白馬村"],
    小谷村: row.totals["小谷村"],
    大町市: row.totals["大町市"],
  }));
  const selectedMonths = observationMonths.filter((month) => month.season === selectedSeason);
  const selectedRecords = tourismRecords.filter((record) => String(record.calendarYear) === selectedYear);
  const usedSymbols = symbolsUsed.filter((symbol) =>
    observationMonths.some(
      (month) =>
        month.meanTemperatureCelsius.symbol === symbol ||
        month.totalSnowfallCentimeters.symbol === symbol ||
        month.maxSnowDepthCentimeters.symbol === symbol,
    ),
  );

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 p-3 sm:p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-xl font-bold text-[#1B2A41]">白馬エリアの雪・気温と利用者数</h1>
        <p className="text-sm text-[#565960]">
          公開データ（気象庁、長野県）から作成した参考値です。施設は「白馬エリア」として扱い、個別の施設や会社の数字は載せていません。
        </p>
        <p className="text-sm text-[#565960]">
          観測の値は白馬観測所（気象庁のアメダス、長野県）です。予報は長野県の予報区の値で、この画面には観測の値だけを載せています。
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">冬の雪と気温（白馬観測所、12月〜3月の合計・平均）</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="min-w-0">
            <ResponsiveContainer width="100%" height={320}>
              <ComposedChart data={seasonChartRows} margin={{ top: 40, right: 8, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="season" tick={{ fontSize: 10 }} angle={-35} textAnchor="end" interval={0} height={56} label={{ value: "シーズン", position: "insideBottom", offset: -2, fontSize: 12 }} />
                <YAxis width={48} tick={{ fontSize: 11 }} label={{ value: "cm", angle: -90, position: "insideLeft", fontSize: 12 }} />
                <Tooltip />
                <Legend itemSorter={keepLegendOrder} verticalAlign="top" align="left" wrapperStyle={{ fontSize: 12, paddingBottom: 4 }} />
                <Bar dataKey="totalSnowfall" name="降雪の合計（cm）" fill="#2F6DB5" />
                <Line dataKey="maxSnowDepth" name="最深積雪（cm）" stroke="#1B2A41" strokeWidth={2} dot connectNulls={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="min-w-0">
            <ResponsiveContainer width="100%" height={270}>
              <LineChart data={seasonChartRows} margin={{ top: 40, right: 8, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="season" tick={{ fontSize: 10 }} angle={-35} textAnchor="end" interval={0} height={56} label={{ value: "シーズン", position: "insideBottom", offset: -2, fontSize: 12 }} />
                <YAxis width={48} tick={{ fontSize: 11 }} label={{ value: "℃", angle: -90, position: "insideLeft", fontSize: 12 }} />
                <Tooltip />
                <Legend itemSorter={keepLegendOrder} verticalAlign="top" align="left" wrapperStyle={{ fontSize: 12, paddingBottom: 4 }} />
                <Line dataKey="meanTemperature" name="平均気温（℃）" stroke="#B5473A" strokeWidth={2} dot connectNulls={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <caption className="pb-2 text-left text-xs text-[#565960]">
                シーズンごとの値。平均気温は12月〜3月の4か月の月平均の平均、降雪の合計は4か月の合計、最深積雪は4か月の最大です。4か月のどれかが空欄のシーズンは合計・平均・最大を空欄にしています。
              </caption>
              <thead>
                <tr className="border-b text-[#565960]">
                  <th scope="col" className="py-1 pr-2">シーズン</th>
                  <th scope="col" className="py-1 pr-2 text-right">平均気温（℃）</th>
                  <th scope="col" className="py-1 pr-2 text-right">降雪の合計（cm）</th>
                  <th scope="col" className="py-1 text-right">最深積雪（cm）</th>
                </tr>
              </thead>
              <tbody>
                {seasons.map((season) => (
                  <tr key={season.season} className="border-b">
                    <th scope="row" className="whitespace-nowrap py-1 pr-2 font-normal">{season.season}</th>
                    <td className="py-1 pr-2 text-right tabular-nums">{formatWithSymbol(season.meanTemperatureCelsius, 1)}</td>
                    <td className="py-1 pr-2 text-right tabular-nums">{formatWithSymbol(season.totalSnowfallCentimeters, 0)}</td>
                    <td className="py-1 text-right tabular-nums">{formatWithSymbol(season.maxSnowDepthCentimeters, 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-2">
            <label className="flex flex-col gap-1 text-sm text-[#1B2A41]">
              シーズンの月別の値
              <select
                value={selectedSeason}
                onChange={(event) => setSelectedSeason(event.target.value)}
                className="h-10 w-full rounded-md border border-[#C9CED6] bg-white px-3"
              >
                {seasons.map((season) => (
                  <option key={season.season} value={season.season}>
                    {season.season}
                  </option>
                ))}
              </select>
            </label>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b text-[#565960]">
                    <th scope="col" className="py-1 pr-2">月</th>
                    <th scope="col" className="py-1 pr-2 text-right">平均気温（℃）</th>
                    <th scope="col" className="py-1 pr-2 text-right">降雪の合計（cm）</th>
                    <th scope="col" className="py-1 text-right">最深積雪（cm）</th>
                  </tr>
                </thead>
                <tbody>
                  {monthOrder.map((monthNumber) => {
                    const month = selectedMonths.find((entry) => entry.month === monthNumber);
                    return (
                      <tr key={monthNumber} className="border-b">
                        <th scope="row" className="whitespace-nowrap py-1 pr-2 font-normal">{monthLabels[monthNumber]}</th>
                        <td className="py-1 pr-2 text-right tabular-nums">{month ? formatWithSymbol(month.meanTemperatureCelsius, 1) : ""}</td>
                        <td className="py-1 pr-2 text-right tabular-nums">{month ? formatWithSymbol(month.totalSnowfallCentimeters, 0) : ""}</td>
                        <td className="py-1 text-right tabular-nums">{month ? formatWithSymbol(month.maxSnowDepthCentimeters, 0) : ""}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-col gap-1 text-xs text-[#565960]">
            <p>観測所：{hakubaObservationStation.name}（長野県、気象庁、観測所番号 prec_no {hakubaObservationStation.precNo}・block_no {hakubaObservationStation.blockNo}）</p>
            <p>空欄は値が無いこと（欠測や掲載なし）を表し、補間はしていません。</p>
            <ul className="flex flex-col gap-0.5">
              {usedSymbols.map((symbol) => (
                <li key={symbol}>
                  <span className="font-mono text-[#1B2A41]">{symbol}</span> {jmaSymbolMeaning(symbol)}
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">観光地の利用者数（白馬村・小谷村・大町市）</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="min-w-0">
            <p className="mb-1 text-xs text-[#565960]">縦軸：延べ利用者数（百人）</p>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={tourismChartRows} margin={{ top: 40, right: 8, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} interval={0} height={40} label={{ value: "年（暦年）", position: "insideBottom", offset: -2, fontSize: 12 }} />
                <YAxis width={64} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend itemSorter={keepLegendOrder} verticalAlign="top" align="left" wrapperStyle={{ fontSize: 12, paddingBottom: 4 }} />
                <Bar dataKey="白馬村" fill="#2F6DB5" />
                <Bar dataKey="小谷村" fill="#5C8A4B" />
                <Bar dataKey="大町市" fill="#B5473A" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <caption className="pb-2 text-left text-xs text-[#565960]">
                年ごとの延べ利用者数（百人）。市村の値は、県の表に印刷された観光地の行を足したものです。大町市の2021年は、県の資料ごとに観光地の範囲と合計が異なるため空欄にしています。2020年以前は、この画面に載せていません。
              </caption>
              <thead>
                <tr className="border-b text-[#565960]">
                  <th scope="col" className="py-1 pr-2">年</th>
                  {tourismMunicipalities.map((municipality) => (
                    <th key={municipality} scope="col" className="py-1 pr-2 text-right">{municipality}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {yearRows.map((row) => (
                  <tr key={row.calendarYear} className="border-b">
                    <th scope="row" className="whitespace-nowrap py-1 pr-2 font-normal">{row.calendarYear}年</th>
                    {tourismMunicipalities.map((municipality) => (
                      <td key={municipality} className="py-1 pr-2 text-right tabular-nums">
                        {formatTotal(row.totals[municipality])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-2">
            <label className="flex flex-col gap-1 text-sm text-[#1B2A41]">
              年の月別の値
              <select
                value={selectedYear}
                onChange={(event) => setSelectedYear(event.target.value)}
                className="h-10 w-full rounded-md border border-[#C9CED6] bg-white px-3"
              >
                {yearRows.map((row) => (
                  <option key={row.calendarYear} value={String(row.calendarYear)}>
                    {row.calendarYear}年
                  </option>
                ))}
              </select>
            </label>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b text-[#565960]">
                    <th scope="col" className="py-1 pr-2">月</th>
                    {tourismMunicipalities.map((municipality) => (
                      <th key={municipality} scope="col" className="py-1 pr-2 text-right">{municipality}（百人）</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tourismMonthLabels.map((label, index) => (
                    <tr key={label} className="border-b">
                      <th scope="row" className="whitespace-nowrap py-1 pr-2 font-normal">{label}</th>
                      {tourismMunicipalities.map((municipality) => {
                        const record = selectedRecords.find((entry) => entry.municipality === municipality);
                        const value = record?.monthlyHundredPersons[index] ?? null;
                        return (
                          <td key={municipality} className="py-1 pr-2 text-right tabular-nums">
                            {value === null ? "" : value.toLocaleString("ja-JP")}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">出典</CardTitle>
        </CardHeader>
        <CardContent className="flex min-w-0 flex-col gap-3 text-sm text-[#1B2A41]">
          <section className="flex flex-col gap-1">
            <h2 className="font-semibold">気温・降雪・積雪（白馬観測所）</h2>
            <p>出典：気象庁ホームページ（過去の気象データ検索、白馬 月別値、2016年〜2026年）。確認日 {checkedOn}。</p>
            <p>
              <a className="underline" href="https://www.data.jma.go.jp/stats/etrn/select/prefecture.php?prec_no=48&block_no=&year=&month=&day=&view=" target="_blank" rel="noreferrer">観測所一覧（長野県）</a>
            </p>
            <p>
              <a className="underline" href="https://www.data.jma.go.jp/stats/data/mdrr/man/remark.html" target="_blank" rel="noreferrer">品質の記号の説明（気象庁）</a>
            </p>
            <p>利用条件：公共データ利用規約（第1.0版）。<a className="underline" href="https://www.jma.go.jp/jma/kishou/info/coment.html" target="_blank" rel="noreferrer">気象庁ホームページの利用規約</a></p>
          </section>
          <section className="flex flex-col gap-1">
            <h2 className="font-semibold">観光地の利用者数（長野県）</h2>
            <p>出典：長野県「観光地利用者数」、令和3年〜令和7年（2021年〜2025年）。確認日 {checkedOn}。</p>
            <p>
              <a className="underline" href="https://www.pref.nagano.lg.jp/kankoki/sangyo/kanko/toukei/riyousya.html" target="_blank" rel="noreferrer">長野県の観光地利用者数の一覧</a>
            </p>
            <p>
              編集：白馬村・小谷村・大町市の値は、県の表に印刷された観光地の行を足して作成しました。
            </p>
            <p className="break-all">
              「出典：観光地利用者数（長野県）、長野県、クリエイティブ・コモンズ・ライセンス表示4.0国際 (http://creativecommons.org/licenses/by/4.0/deed.ja)」
            </p>
          </section>
        </CardContent>
      </Card>
    </main>
  );
}
