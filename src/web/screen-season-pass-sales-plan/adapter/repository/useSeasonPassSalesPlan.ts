import { useCallback, useEffect, useState } from "react";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import {
  parseMarketTicketPrice,
  type MarketTicketPrice,
} from "../../../../domain/market-ticket-price/market-ticket-price";
import type { TicketTierSalesRecord } from "../../../../domain/ticket-tier-sales-record/ticket-tier-sales-record";
import { parseTicketTierSalesCsv } from "../../../../domain/ticket-tier-sales-record/ticket-tier-sales-csv";
import {
  ticketTierSalesBodyError,
  ticketTierSalesLimitMessages,
  ticketTierSalesLengthErrors,
} from "../../../../domain/ticket-tier-sales-record/ticket-tier-sales-limits";

type CsvError = { line: number; reason: string };
type RecordInput = Omit<TicketTierSalesRecord, "id" | "createdAt">;
export type SeasonPassSalesPlanRepository = {
  records: TicketTierSalesRecord[];
  market: MarketTicketPrice | null;
  loading: boolean;
  error: string | null;
  csvErrors: CsvError[];
  createRecord: (record: RecordInput) => Promise<void>;
  importCsv: (csv: string) => Promise<void>;
};

async function requestSeasonPassPlan(
  facilityId: string,
): Promise<{ records: TicketTierSalesRecord[]; market: MarketTicketPrice }> {
  if (!facilityId) {
    const marketResponse = await fetch(
      `${APP_BASE_PATH}/api/market-ticket-price`,
      { credentials: "same-origin" },
    );
    if (!marketResponse.ok) throw new Error("データを取得できません");
    const parsed = parseMarketTicketPrice(await marketResponse.json());
    if (!parsed.ok) throw new Error(parsed.reason);
    return { records: [], market: parsed.value };
  }
  const [salesResponse, marketResponse] = await Promise.all([
    fetch(
      `${APP_BASE_PATH}/api/ticket-tier-sales?facilityId=${encodeURIComponent(facilityId)}`,
      { credentials: "same-origin" },
    ),
    fetch(`${APP_BASE_PATH}/api/market-ticket-price`, {
      credentials: "same-origin",
    }),
  ]);
  if (!salesResponse.ok) throw new Error("データを取得できません");
  const sales = (await salesResponse.json()) as {
    records?: TicketTierSalesRecord[];
  };
  if (!marketResponse.ok) throw new Error("データを取得できません");
  const parsed = parseMarketTicketPrice(await marketResponse.json());
  if (!parsed.ok) throw new Error(parsed.reason);
  return { records: sales.records ?? [], market: parsed.value };
}

export function useSeasonPassSalesPlan(
  facilityId: string,
): SeasonPassSalesPlanRepository {
  const [records, setRecords] = useState<TicketTierSalesRecord[]>([]);
  const [market, setMarket] = useState<MarketTicketPrice | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [csvErrors, setCsvErrors] = useState<CsvError[]>([]);
  const [trackedFacilityId, setTrackedFacilityId] = useState(facilityId);
  if (trackedFacilityId !== facilityId) {
    setTrackedFacilityId(facilityId);
    setLoading(true);
    setError(null);
  }
  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const plan = await requestSeasonPassPlan(facilityId);
      setRecords(plan.records);
      setMarket(plan.market);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "データを取得できません",
      );
    } finally {
      setLoading(false);
    }
  }, [facilityId]);
  useEffect(() => {
    requestSeasonPassPlan(facilityId)
      .then((plan) => {
        setRecords(plan.records);
        setMarket(plan.market);
      })
      .catch((caught: unknown) => {
        setError(
          caught instanceof Error ? caught.message : "データを取得できません",
        );
      })
      .finally(() => setLoading(false));
  }, [facilityId]);
  const createRecord = useCallback(
    async (record: RecordInput) => {
      const reasons = ticketTierSalesLengthErrors(record);
      const body = JSON.stringify({ facilityId, record });
      const bodyError = ticketTierSalesBodyError(body);
      if (bodyError) reasons.push(bodyError);
      if (reasons.length) throw new Error(reasons.join("、"));
      const response = await fetch(`${APP_BASE_PATH}/api/ticket-tier-sales`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        credentials: "same-origin",
      });
      if (!response.ok) {
        const responseBody = (await response.json().catch(() => null)) as { messages?: string[] } | null;
        throw new Error(responseBody?.messages?.join("、") || "販売記録を保存できません");
      }
      await reload();
    },
    [facilityId, reload],
  );
  const importCsv = useCallback(
    async (csv: string) => {
      const parsed = parseTicketTierSalesCsv(csv, facilityId);
      const body = JSON.stringify({ facilityId, csv });
      const bodyError = ticketTierSalesBodyError(body);
      if (bodyError) {
        setCsvErrors([{ line: 1, reason: bodyError }]);
        return;
      }
      if (
        !parsed.ok &&
        parsed.errors.some(
          (error) => Object.values(ticketTierSalesLimitMessages).some((message) => message === error.reason),
        )
      ) {
        setCsvErrors(parsed.errors);
        return;
      }
      const response = await fetch(
        `${APP_BASE_PATH}/api/ticket-tier-sales/csv`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          credentials: "same-origin",
        },
      );
      if (!response.ok) {
        const responseBody = (await response.json()) as { errors?: CsvError[]; messages?: string[] };
        setCsvErrors(responseBody.errors ?? (responseBody.messages ?? []).map((reason) => ({ line: 1, reason })));
        return;
      }
      setCsvErrors([]);
      await reload();
    },
    [facilityId, reload],
  );
  return {
    records,
    market,
    loading,
    error,
    csvErrors,
    createRecord,
    importCsv,
  };
}
