import { keepLegendOrder } from "../../../lib/chart-legend";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MarketTicketPrice } from "../../../../domain/market-ticket-price/market-ticket-price";

type Product =
  MarketTicketPrice["products"][keyof MarketTicketPrice["products"]];
export type MarketTicketPriceMonthlyChartProps = { product: Product };

const monthsThrough = (
  months: Product["months"],
  firstSaleMonth: Product["firstSaleMonth"],
): string[] => {
  const values = months.map((item) => item.month);
  const first = firstSaleMonth
    .map((item) => item.month)
    .sort()
    .at(0);
  const start = first ?? values.sort().at(0) ?? "2026-01";
  const result: string[] = [];
  let cursor = new Date(`${start}-01T00:00:00Z`);
  const end = new Date(`${Number(start.slice(0, 4)) + 1}-05-01T00:00:00Z`);
  while (cursor <= end) {
    result.push(cursor.toISOString().slice(0, 7));
    cursor = new Date(
      Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1),
    );
  }
  return result;
};

export function MarketTicketPriceMonthlyChart({
  product,
}: MarketTicketPriceMonthlyChartProps) {
  const source = new Map(product.months.map((item) => [item.month, item]));
  const data = monthsThrough(product.months, product.firstSaleMonth).map(
    (month) => {
      const item = source.get(month);
      const hasRange =
        item?.discountMinPercent !== null && item?.discountMaxPercent !== null;
      return {
        month,
        listCount: item?.listCount ?? 0,
        median: item?.discountMedianPercent ?? null,
        min: item?.discountMinPercent ?? null,
        band: hasRange
          ? (item?.discountMaxPercent ?? 0) - (item?.discountMinPercent ?? 0)
          : null,
      };
    },
  );

  return (
    <div className="w-full space-y-4">
      <div>
        <p className="mb-1 text-sm font-semibold">販売中の料金表の件数（件）</p>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis width={40} tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip />
              <Legend itemSorter={keepLegendOrder} wrapperStyle={{ fontSize: 12 }} />
              <Bar
                dataKey="listCount"
                name="料金表の件数（件）"
                fill="#64748b"
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div>
        <p className="mb-1 text-sm font-semibold">割引率（%）</p>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis width={40} unit="%" tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend itemSorter={keepLegendOrder} wrapperStyle={{ fontSize: 12 }} />
              <Area
                dataKey="min"
                name="割引の最小（%）"
                stackId="discount"
                fill="transparent"
                stroke="none"
                legendType="none"
                isAnimationActive={false}
              />
              <Area
                dataKey="band"
                name="割引の範囲（%）"
                stackId="discount"
                fill="#93c5fd"
                stroke="none"
                isAnimationActive={false}
              />
              <Line
                dataKey="median"
                name="割引の中央値（%）"
                stroke="#0f766e"
                connectNulls
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
      <p className="text-sm">販売開始日が未掲載の料金表 {product.undatedListCount} 件</p>
    </div>
  );
}
