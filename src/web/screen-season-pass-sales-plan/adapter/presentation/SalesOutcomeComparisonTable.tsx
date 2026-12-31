import type { SalesOutcome } from "../../../../domain/ticket-tier-sales-record/ticket-tier-sales-plan";

export type SalesOutcomeComparisonTableProps = {
  outcomes: readonly (SalesOutcome | null)[];
};

const outcomeValue = (
  outcome: SalesOutcome | null,
  key: keyof SalesOutcome,
) => {
  if (!outcome) return "";
  if (key === "remainingUnits")
    return outcome.remainingUnits === null
      ? "上限なし"
      : outcome.remainingUnits;
  if (key === "unitsPerDayByTier") {
    return Object.entries(outcome.unitsPerDayByTier)
      .map(([tier, units]) => `${tier}: ${units}`)
      .join(" / ");
  }
  if (key === "cumulativeUnitsSold")
    return outcome.cumulativeUnitsSold.join(" / ");
  return outcome[key] ?? "";
};

export function SalesOutcomeComparisonTable({
  outcomes,
}: SalesOutcomeComparisonTableProps) {
  const rows: [string, keyof SalesOutcome][] = [
    ["売り切れる日", "soldOutDate"],
    ["総枚数", "totalCount"],
    ["残り枚数", "remainingUnits"],
    ["段階ごとの1日枚数", "unitsPerDayByTier"],
    ["累計販売枚数", "cumulativeUnitsSold"],
    ["売上", "salesYen"],
  ];
  return (
    <div className="overflow-x-auto">
      <table className="min-w-[700px] text-sm">
        <thead>
          <tr>
            <th />
            <th>記録のまま</th>
            <th>計算 1（販売日で決まる）</th>
            <th>計算 2（段階で決まる）</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, key]) => (
            <tr key={label}>
              <th>{label}</th>
              {[0, 1, 2].map((index) => (
                <td key={index}>
                  {outcomeValue(outcomes[index] ?? null, key)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
