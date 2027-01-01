import { useEffect, useMemo, useState } from "react";
import {
  projectByDayOutcome,
  projectByTierOutcome,
  recordedSalesOutcome,
  verifyProjection,
} from "../../domain/ticket-tier-sales-record/ticket-tier-sales-plan";
import { useSeasonPassSalesPlan } from "./adapter/repository/useSeasonPassSalesPlan";
import { useAreaVisitorForecast } from "../screen-area-visitor-forecast/adapter/repository/useAreaVisitorForecast";
import { averageVisitorsByMonth } from "../../domain/area-visitor-forecast/monthly-visitor-average";
import { SeasonPassSalesPlanView } from "./adapter/presentation/SeasonPassSalesPlanView";
import { buildSeasonPassSalesPlanExamples } from "./domain/season-pass-sales-plan-examples";

type SeasonPassSalesPlanScreenProps = {
  facilityId: string;
  periodDays: number;
  onExampleQuestionsChange?: (questions: readonly string[]) => void;
  registrationGuidanceReleased?: boolean;
};

export default function SeasonPassSalesPlanScreen({
  facilityId,
  periodDays,
  onExampleQuestionsChange,
  registrationGuidanceReleased = false,
}: SeasonPassSalesPlanScreenProps) {
  void periodDays;
  const data = useSeasonPassSalesPlan(facilityId);
  const area = useAreaVisitorForecast(facilityId);
  const visitorAverages = useMemo(
    () => (area === null ? [] : averageVisitorsByMonth(area.history)),
    [area],
  );
  const visitorPeriod =
    area === null || area.history.length === 0
      ? null
      : `${area.history[0]?.season}〜${area.history[area.history.length - 1]?.season} シーズン`;
  const [ticketType, setTicketType] = useState<
    "season_pass" | "advance_ticket"
  >("season_pass");
  const [starts, setStarts] = useState<Record<string, string>>({});
  const records = data.records.filter(
    (record) => record.ticketType === ticketType,
  );
  const examples = useMemo(
    () =>
      buildSeasonPassSalesPlanExamples({
        product: data.market?.products[ticketType] ?? null,
        visitorAverages,
      }),
    [data.market, ticketType, visitorAverages],
  );
  const tiers = useMemo(
    () =>
      [...new Map(records.map((record) => [record.tierName, record.saleDate]))]
        .map(([tierName, recordedStart]) => ({ tierName, recordedStart }))
        .sort((left, right) =>
          left.recordedStart.localeCompare(right.recordedStart),
        ),
    [records],
  );
  const projection = useMemo(() => {
    if (!records.length) {
      return { outcomes: [null, null, null] as const, error: null };
    }
    try {
      return {
        outcomes: [
          recordedSalesOutcome(records),
          projectByDayOutcome(records, starts),
          projectByTierOutcome(records, starts),
        ] as const,
        error: null,
      };
    } catch (caught) {
      return {
        outcomes: [recordedSalesOutcome(records), null, null] as const,
        error:
          caught instanceof Error
            ? caught.message
            : "段階の日付を確認してください",
      };
    }
  }, [records, starts]);

  const [trackedTicketType, setTrackedTicketType] = useState(ticketType);
  if (trackedTicketType !== ticketType) {
    setTrackedTicketType(ticketType);
    setStarts({});
  }

  useEffect(() => {
    onExampleQuestionsChange?.(examples);
    return () => onExampleQuestionsChange?.([]);
  }, [examples, onExampleQuestionsChange]);

  return (
    <SeasonPassSalesPlanView
      records={records}
      ticketType={ticketType}
      market={data.market}
      loading={data.loading}
      error={data.error}
      csvErrors={data.csvErrors}
      onTicketTypeChange={setTicketType}
      onImportCsv={data.importCsv}
      onCreateRecord={data.createRecord}
      tiers={tiers}
      starts={starts}
      outcomes={projection.outcomes}
      verification={verifyProjection(records)}
      projectionError={projection.error}
      facilityId={facilityId}
      onTierStartsChange={setStarts}
      visitorAverages={visitorAverages}
      visitorPeriod={visitorPeriod}
      registrationGuidanceReleased={registrationGuidanceReleased}
    />
  );
}
