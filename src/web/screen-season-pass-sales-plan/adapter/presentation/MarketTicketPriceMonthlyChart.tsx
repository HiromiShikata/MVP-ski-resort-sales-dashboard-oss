import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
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
    <div className="overflow-x-auto">
      <div className="h-64 min-w-[560px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Area
              dataKey="min"
              name="割引最小"
              stackId="discount"
              fill="transparent"
              stroke="none"
            />
            <Area
              dataKey="band"
              name="割引範囲"
              stackId="discount"
              fill="#93c5fd"
              stroke="none"
            />
            <Bar dataKey="listCount" name="料金表件数" fill="#64748b" />
            <Line
              dataKey="median"
              name="割引中央値"
              stroke="#0f766e"
              connectNulls
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <span className="text-sm">販売開始日なし {product.undatedListCount}</span>
    </div>
  );
}
