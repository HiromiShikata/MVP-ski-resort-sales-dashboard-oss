import type { MarketTicketPrice } from "../../../../domain/market-ticket-price/market-ticket-price";
import type {
  ProjectionVerification,
  SalesOutcome,
  TicketTierSalesRecord,
} from "../../../../domain/ticket-tier-sales-record/ticket-tier-sales-plan";
import type { TicketType } from "../../../../domain/ticket-tier-sales-record/ticket-tier-sales-record";
import { MarketSummary } from "./MarketSummary";
import { MarketTicketPriceMonthlyChart } from "./MarketTicketPriceMonthlyChart";
import { MarketTicketPriceMonthlyTable } from "./MarketTicketPriceMonthlyTable";
import { ProjectionVerificationTable } from "./ProjectionVerificationTable";
import { SalesOutcomeComparisonTable } from "./SalesOutcomeComparisonTable";
import { TicketTierSalesRecordCsvForm } from "./TicketTierSalesRecordCsvForm";
import { TicketTierSalesRecordForm } from "./TicketTierSalesRecordForm";
import { TicketTierSalesRecordTable } from "./TicketTierSalesRecordTable";
import { TierStartDateInputs } from "./TierStartDateInputs";
import { VisitorPeakMonthsTable } from "./VisitorPeakMonthsTable";
import type { MonthlyVisitorAverage } from "../../../../domain/area-visitor-forecast/monthly-visitor-average";

const panel = "rounded-lg border bg-white p-4 shadow-xs";
type CsvError = { line: number; reason: string };

export type SeasonPassSalesPlanViewProps = {
  records: readonly TicketTierSalesRecord[];
  ticketType: TicketType;
  market: MarketTicketPrice | null;
  loading: boolean;
  error: string | null;
  csvErrors: readonly CsvError[];
  onTicketTypeChange: (type: TicketType) => void;
  onImportCsv: (csv: string) => Promise<void>;
  onCreateRecord: (
    record: Omit<TicketTierSalesRecord, "id" | "createdAt">,
  ) => Promise<void>;
  tiers: readonly { tierName: string; recordedStart: string }[];
  starts: Readonly<Record<string, string>>;
  outcomes: readonly (SalesOutcome | null)[];
  verification: ProjectionVerification | null;
  projectionError: string | null;
  facilityId: string;
  onTierStartsChange: (starts: Record<string, string>) => void;
  visitorAverages: readonly MonthlyVisitorAverage[];
  visitorPeriod: string | null;
  registrationGuidanceReleased?: boolean;
};

export function SeasonPassSalesPlanView(props: SeasonPassSalesPlanViewProps) {
  const product = props.market?.products[props.ticketType];
  return (
    <div className="mx-auto max-w-7xl space-y-4 bg-slate-50 p-4 text-slate-900">
      <h2 className="text-xl font-semibold">シーズン券・前売り券の販売計画</h2>
      {props.loading && <span className="text-sm">読み込み中</span>}
      {props.error && (
        <div role="alert" className="text-sm text-red-700">
          {props.error}
        </div>
      )}
      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">券の種類</h2>
          <select
            aria-label="券の種類"
            value={props.ticketType}
            onChange={(event) =>
              props.onTicketTypeChange(event.target.value as TicketType)
            }
          >
            <option value="season_pass">シーズン券</option>
            <option value="advance_ticket">前売り券</option>
          </select>
        </div>
        <h2 className="mt-3 font-semibold">市場価格</h2>
        {product && props.market && (
          <div className="space-y-4">
            <MarketSummary
              product={product}
              ticketLabel={props.ticketType === "season_pass" ? "シーズン券" : "前売り券"}
              season={props.market.season}
              checkedAt={props.market.checkedAt}
              visitorAverages={props.visitorAverages}
              registrationGuidanceReleased={props.registrationGuidanceReleased}
            />
            <MarketTicketPriceMonthlyChart product={product} />
            <MarketTicketPriceMonthlyTable months={product.months} />
            <VisitorPeakMonthsTable
              averages={props.visitorAverages}
              period={props.visitorPeriod}
            />
          </div>
        )}
      </section>
      <section className={panel}>
        <h2 className="mb-3 font-semibold">販売記録</h2>
        <TicketTierSalesRecordTable records={props.records} />
        <div className="mt-4">
          <TicketTierSalesRecordForm
            facilityId={props.facilityId}
            ticketType={props.ticketType}
            onSubmit={props.onCreateRecord}
          />
        </div>
        <div className="mt-4">
          <TicketTierSalesRecordCsvForm
            errors={props.csvErrors}
            onSubmit={props.onImportCsv}
          />
        </div>
      </section>
      {props.records.length === 0 && (
        <section className={panel}>
          <h2 className="font-semibold">販売結果</h2>
          <p className="mt-2 text-sm">
            販売記録を登録すると、売り切れの日と売上の見込みがここに表示されます
          </p>
        </section>
      )}
      {props.records.length > 0 && (
        <section className={panel}>
          <h2 className="mb-3 font-semibold">販売結果</h2>
          <TierStartDateInputs
            tiers={props.tiers}
            starts={props.starts}
            onChange={props.onTierStartsChange}
          />
          {props.projectionError && (
            <div role="alert" className="text-sm text-red-700">
              {props.projectionError}
            </div>
          )}
          <SalesOutcomeComparisonTable outcomes={props.outcomes} />
          <ProjectionVerificationTable verification={props.verification} />
        </section>
      )}
    </div>
  );
}
