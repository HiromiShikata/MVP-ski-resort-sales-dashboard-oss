import { keepLegendOrder } from "../../../lib/chart-legend";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ReactNode } from "react";
import { Card } from "../../../components/ui/card";
import { cn } from "../../../lib/utils";
import { RegistrationGuidance } from "../../../components/registration-guidance/RegistrationGuidance";
import {
  salesCategories,
  type FacilityComparison,
  type FacilityComparisonRow,
  type SalesCategoryId,
} from "../../domain/facility-comparison";

const textColor = "#1B2A41";
const primaryColor = "#2F5E9E";
const accentColor = "#F2C46D";
const surfaceColor = "#F6F7F9";
const lineColor = "#BDBFC3";
const mutedColor = "#565960";

const salesCategoryColorById: Record<SalesCategoryId, string> = {
  liftTicket: primaryColor,
  restaurant: "#6F8FBF",
  shop: "#A9BEDB",
  parking: lineColor,
};

const integerFormatter = new Intl.NumberFormat("ja-JP");

function percentSignedFormat(percent: number | null): string {
  if (percent === null) return "—";
  if (percent > 0) return `＋${percent}%`;
  if (percent < 0) return `−${Math.abs(percent)}%`;
  return "±0%";
}

function percentToneClassName(percent: number | null): string {
  if (percent === null) return "font-bold text-[#565960]";
  if (percent > 0) return "font-bold text-[#2F5E9E]";
  if (percent < 0) return "font-bold text-[#B5473A]";
  return "font-bold text-[#565960]";
}

function panelClassName(className?: string): string {
  return cn("rounded-[10px] border-[#BDBFC3] bg-white p-5 text-[#1B2A41] shadow-none", className);
}

function FacilityComparisonKpiCard({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Card className={panelClassName()}>
      <p className="text-xs text-[#565960]">{label}</p>
      <p className="mt-1 text-[26px] font-bold">{children}</p>
    </Card>
  );
}

function FacilityComparisonTableRow({ row }: { row: FacilityComparisonRow }) {
  const cellClassName = cn("whitespace-nowrap border-b border-[#BDBFC3] px-1 py-2 text-right text-xs", row.isSelected && "bg-[#E9EFF8]");
  return (
    <tr data-selected={row.isSelected}>
      <td className={cn(cellClassName, "text-left")}>
        <span className={cn(row.isSelected && "font-bold")}>{row.facilityName}</span>
        {row.isSelected && (
          <span className="ml-2 rounded bg-[#E9EFF8] px-2 py-0.5 text-[11px] text-[#2F5E9E] ring-1 ring-[#F2C46D]">選択中</span>
        )}
      </td>
      <td className={cn(cellClassName, row.isSelected && "font-bold")}>{row.salesManYen === null ? "—" : `${integerFormatter.format(row.salesManYen)} 万円`}</td>
      {salesCategories.map((category) => (
        <td key={category.id} className={cn(cellClassName, "text-[#565960]")}>
          {row.salesManYenByCategory[category.id] === null ? "—" : integerFormatter.format(row.salesManYenByCategory[category.id] ?? 0)}
        </td>
      ))}
      <td className={cn(cellClassName, percentToneClassName(row.yoyPercent))}>{percentSignedFormat(row.yoyPercent)}</td>
      <td className={cellClassName}>{row.advanceTicketRatioPercent === null ? "—" : `${row.advanceTicketRatioPercent}%`}</td>
      <td className={cellClassName}>{row.visitorCount === null ? "—" : integerFormatter.format(row.visitorCount)}</td>
    </tr>
  );
}

function FacilityComparisonTable({ comparison }: { comparison: FacilityComparison }) {
  const headerClassName = "whitespace-normal break-keep border-b border-[#BDBFC3] px-1 py-2 text-right text-xs font-medium text-[#565960]";
  const totalCellClassName = "whitespace-nowrap border-b border-[#BDBFC3] px-1 py-2 text-right text-xs font-bold";
  return (
    <table className="w-full">
      <thead>
        <tr>
          <th className={cn(headerClassName, "text-left")}>施設</th>
          <th className={headerClassName}>直近{comparison.periodDays}日 売上</th>
          {salesCategories.map((category) => (
            <th key={category.id} className={headerClassName}>
              {category.name}
            </th>
          ))}
          <th className={headerClassName}>前年比</th>
          <th className={headerClassName}>前売り比率</th>
          <th className={headerClassName}>来場者数</th>
        </tr>
      </thead>
      <tbody>
        {comparison.rows.map((row) => (
          <FacilityComparisonTableRow key={row.facilityId} row={row} />
        ))}
        <tr>
          <td className={cn(totalCellClassName, "text-left")}>合計</td>
          <td className={totalCellClassName}>{comparison.summary.salesManYen === null ? "—" : `${integerFormatter.format(comparison.summary.salesManYen)} 万円`}</td>
          {salesCategories.map((category) => (
            <td key={category.id} className={totalCellClassName}>
              {comparison.summary.salesManYenByCategory[category.id] === null ? "—" : integerFormatter.format(comparison.summary.salesManYenByCategory[category.id] ?? 0)}
            </td>
          ))}
          <td className={totalCellClassName} />
          <td className={totalCellClassName} />
          <td className={totalCellClassName}>{comparison.summary.visitorCount === null ? "—" : integerFormatter.format(comparison.summary.visitorCount)}</td>
        </tr>
      </tbody>
    </table>
  );
}

function yoyBarColor(row: FacilityComparisonRow): string {
  if (row.yoyPercent !== null && row.yoyPercent < 0) return lineColor;
  if (row.isSelected) return accentColor;
  return primaryColor;
}

export function yoyAxisDomain(minimum: number, maximum: number): [number, number] {
  const lower = Math.min(0, minimum);
  const upper = Math.max(0, maximum);
  return [lower, upper];
}

function FacilityComparisonYoyChart({ comparison }: { comparison: FacilityComparison }) {
  const chartRows = comparison.rows.map((row) => ({ ...row, yoyPercent: row.yoyPercent ?? 0, yoyLabel: percentSignedFormat(row.yoyPercent) }));
  const yoyValues = chartRows.map((row) => row.yoyPercent);
  const yoyDomain = yoyAxisDomain(Math.min(0, ...yoyValues), Math.max(0, ...yoyValues));
  const plotRows: object[] = chartRows.length === 0 ? [{}] : chartRows;
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={plotRows} layout="vertical" margin={{ top: 0, right: 48, bottom: 0, left: 0 }}>
        <XAxis type="number" hide domain={yoyDomain} allowDataOverflow />
        <YAxis type="category" dataKey="facilityName" width={128} tickLine={false} axisLine={false} tick={{ fill: textColor, fontSize: 13 }} />
        <ReferenceLine x={0} stroke={lineColor} />
        <Bar dataKey="yoyPercent" barSize={20} radius={4} background={{ fill: surfaceColor }} isAnimationActive={false}>
          {chartRows.map((row) => (
            <Cell key={row.facilityId} fill={yoyBarColor(row)} />
          ))}
          <LabelList dataKey="yoyLabel" position="right" fill={textColor} fontSize={13} fontWeight={700} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function FacilityComparisonSalesCategoryChart({ comparison }: { comparison: FacilityComparison }) {
  const chartRows = comparison.rows.map((row) => ({ facilityName: row.facilityName, isSelected: row.isSelected, ...row.salesManYenByCategory }));
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={chartRows} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
        <CartesianGrid horizontal={false} stroke={surfaceColor} />
        <XAxis type="number" tick={{ fill: mutedColor, fontSize: 12 }} tickFormatter={(value: number) => integerFormatter.format(value)} unit=" 万円" />
        <YAxis
          type="category"
          dataKey="facilityName"
          width={128}
          tickLine={false}
          axisLine={false}
          tick={({ x, y, payload }: { x: string | number; y: string | number; payload: { value: string } }) => {
            const isSelected = chartRows.some((row) => row.facilityName === payload.value && row.isSelected);
            return (
              <text x={Number(x)} y={Number(y)} dy={4} textAnchor="end" fill={textColor} fontSize={13} fontWeight={isSelected ? 700 : 400}>
                {payload.value}
              </text>
            );
          }}
        />
        <Tooltip formatter={(value) => `${integerFormatter.format(Number(value ?? 0))} 万円`} cursor={{ fill: surfaceColor }} />
        <Legend itemSorter={keepLegendOrder} iconType="square" wrapperStyle={{ fontSize: 12, color: mutedColor }} />
        {salesCategories.map((category) => (
          <Bar
            key={category.id}
            dataKey={category.id}
            name={category.name}
            stackId="sales"
            barSize={20}
            fill={salesCategoryColorById[category.id]}
            isAnimationActive={false}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function FacilityComparisonView({ comparison, guidance = null }: { comparison: FacilityComparison; guidance?: { message: string; action: { label: string; onClick: () => void } | null } | null }) {
  const { summary } = comparison;
  return (
    <section className="flex flex-col gap-5 text-[#1B2A41]" aria-label="施設の比較">
      {guidance ? (
        <RegistrationGuidance
          message={guidance.message}
          action={guidance.action}
        />
      ) : null}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <FacilityComparisonKpiCard label={`直近${comparison.periodDays}日 売上 合計`}>
          {summary.salesManYen === null ? "—" : <>{integerFormatter.format(summary.salesManYen)} <span className="text-sm">万円</span></>}
        </FacilityComparisonKpiCard>
        <FacilityComparisonKpiCard label="前年比 平均">
          <span className={percentToneClassName(summary.yoyAveragePercent)}>{percentSignedFormat(summary.yoyAveragePercent)}</span>
        </FacilityComparisonKpiCard>
        <FacilityComparisonKpiCard label="前売り比率 平均">
          {summary.advanceTicketRatioAveragePercent === null ? "—" : `${summary.advanceTicketRatioAveragePercent}%`}
        </FacilityComparisonKpiCard>
        <FacilityComparisonKpiCard label="来場者数 合計">
          {summary.visitorCount === null ? "—" : <>{integerFormatter.format(summary.visitorCount)} <span className="text-sm">人</span></>}
        </FacilityComparisonKpiCard>
      </div>
      <div className="grid grid-cols-1 gap-5 2xl:grid-cols-5">
        <Card className={panelClassName("overflow-x-auto 2xl:col-span-3")}>
          <h2 className="mb-3 font-serif font-bold">施設別 比較</h2>
          <FacilityComparisonTable comparison={comparison} />
          <p className="mt-2 text-xs text-[#565960]">前年比は期間の売上を364日前の同じ日数の売上と比べた増減率、前売り比率は期間内の利用日の前売り券の金額を期間の売上で割った率です。</p>
        </Card>
        <Card className={panelClassName("2xl:col-span-2")}>
          <h2 className="mb-3 font-serif font-bold">前年比（％）</h2>
          <FacilityComparisonYoyChart comparison={comparison} />
        </Card>
      </div>
      <Card className={panelClassName()}>
        <h2 className="mb-3 font-serif font-bold">売上の内訳（万円）</h2>
        <FacilityComparisonSalesCategoryChart comparison={comparison} />
      </Card>
    </section>
  );
}
