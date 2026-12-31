import type { ProjectionVerification } from "../../../../domain/ticket-tier-sales-record/ticket-tier-sales-plan";
export type ProjectionVerificationTableProps = {
  verification: ProjectionVerification | null;
};
export function ProjectionVerificationTable({
  verification,
}: ProjectionVerificationTableProps) {
  if (!verification) return null;
  const percent = (value: number | null) =>
    value === null ? "" : `${value.toFixed(1)}%`;
  return (
    <div className="overflow-x-auto">
      <table className="min-w-[620px] text-sm">
        <caption>
          {verification.latestSeason} / {verification.previousSeason}
        </caption>
        <thead>
          <tr>
            <th></th>
            <th>件数差</th>
            <th>売上差</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th>日次</th>
            <td>{percent(verification.byDay.countDifferencePercent)}</td>
            <td>{percent(verification.byDay.salesDifferencePercent)}</td>
          </tr>
          <tr>
            <th>段階</th>
            <td>{percent(verification.byTier.countDifferencePercent)}</td>
            <td>{percent(verification.byTier.salesDifferencePercent)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
