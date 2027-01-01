import { useEffect, useMemo, useState } from "react";
import { APP_BASE_PATH } from "../../shared/app-path";
import { useSalesRecordList } from "../screen-sales-registration/adapter/repository/useSalesRecordList";
import {
  AdSiteAccessView,
  type AdSiteAccessChartData,
} from "./adapter/presentation/AdSiteAccessView";
import {
  adChannels,
  buildAdWeeks,
  buildChannelRows,
  summarizeWeeks,
  type ChannelFilter,
  type RegisteredAdSiteAccess,
  type RegisteredAdvanceTicket,
} from "./domain/ad-site-access-data";
import { buildAdSiteAccessExamples } from "./domain/ad-site-access-examples";
import type { WebFacility } from "../domain/facility";
import type { Role } from "../../domain/auth/permission";
import { canReadScreen } from "../home/domain/screen-access";

export default function AdSiteAccessScreen({
  facilityId,
  periodDays,
  facilities = [], facilitiesLoaded = false, onOpen, onExampleQuestionsChange, role, registrationGuidanceReleased = false,
}: {
  facilityId: string;
  periodDays: number;
  facilities?: WebFacility[]; facilitiesLoaded?: boolean; onOpen?: (screen: import("../home/domain/screens").ScreenKey) => void; onExampleQuestionsChange?: (questions: readonly string[]) => void; role?: Role; registrationGuidanceReleased?: boolean;
}) {
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>("all");
  const { records: salesRecords, loadedFacilityId: salesLoadedFacilityId, isLoading: salesLoading, loadError: salesLoadError } = useSalesRecordList(facilityId);
  const [adRecords, setAdRecords] = useState<RegisteredAdSiteAccess[]>([]);
  const [advanceTickets, setAdvanceTickets] = useState<
    RegisteredAdvanceTicket[]
  >([]);
  const [loadStatus, setLoadStatus] = useState<"loading" | "loaded" | "failed">("loading");
  const [loadedFacilityId, setLoadedFacilityId] = useState<string | null>(null);
  const [trackedFacilityId, setTrackedFacilityId] = useState(facilityId);
  if (trackedFacilityId !== facilityId) {
    setTrackedFacilityId(facilityId);
    setLoadStatus("loading");
    if (!facilityId) {
      setAdRecords([]);
      setAdvanceTickets([]);
      setLoadedFacilityId(null);
    }
  }
  useEffect(() => {
    if (!facilityId) return;
    const controller = new AbortController();
    const load = async () => {
      const [adResponse, ticketResponse] = await Promise.all([
        fetch(
          `${APP_BASE_PATH}/api/ad-site-access?facilityId=${encodeURIComponent(facilityId)}`,
          { credentials: "same-origin", signal: controller.signal },
        ),
        fetch(
          `${APP_BASE_PATH}/api/advance-tickets?facilityId=${encodeURIComponent(facilityId)}`,
          { credentials: "same-origin", signal: controller.signal },
        ),
      ]);
      if (!adResponse.ok || !ticketResponse.ok) throw new Error("load failed");
      const adBody = (await adResponse.json()) as {
        records?: RegisteredAdSiteAccess[];
      };
      const ticketBody = (await ticketResponse.json()) as {
        records?: RegisteredAdvanceTicket[];
      };
      setAdRecords(adBody.records ?? []);
      setAdvanceTickets(ticketBody.records ?? []);
      setLoadStatus("loaded");
      setLoadedFacilityId(facilityId);
    };
    void load().catch(() => {
      setAdRecords([]);
      setAdvanceTickets([]);
      setLoadedFacilityId(facilityId);
      if (!controller.signal.aborted) setLoadStatus("failed");
    });
    return () => controller.abort();
  }, [facilityId]);
  const weeks = useMemo(
    () =>
      buildAdWeeks(
        facilityId,
        periodDays,
        salesRecords,
        adRecords,
        advanceTickets,
      ),
    [facilityId, periodDays, salesRecords, adRecords, advanceTickets],
  );
  const summaries = useMemo(
    () => summarizeWeeks(weeks, channelFilter),
    [weeks, channelFilter],
  );
  const rows = useMemo(
    () => buildChannelRows(weeks, channelFilter),
    [weeks, channelFilter],
  );
  const lowestCostPerPurchase = useMemo(() => {
    const costs = rows.flatMap((row) => (row.costPerPurchase === null ? [] : [row.costPerPurchase]));
    return costs.length === 0 ? null : Math.min(...costs);
  }, [rows]);
  const visibleChannels = adChannels.filter(
    ({ id }) => channelFilter === "all" || channelFilter === id,
  );
  const totalSpendValues = summaries.map((week) => week.totalSpend).filter((value): value is number => value !== null);
  const totalSpend = totalSpendValues.length === 0 ? null : totalSpendValues.reduce((sum, value) => sum + value, 0);
  const chartData = useMemo(
    () => summaries.map((week) => ({
      label: week.label,
      sessions: week.sessions,
      advanceTicketSales: week.advanceTicketSales,
      ...Object.fromEntries(
        adChannels.map(({ id }) => [
          id,
          week.spendByChannel[id] === null
            ? null
            : Math.round(week.spendByChannel[id] / 1000) / 10,
        ]),
      ),
    })) as AdSiteAccessChartData[],
    [summaries],
  );
  const selectedName =
    adChannels.find((option) => option.id === channelFilter)?.name ?? "";
  const sessionsLabel = channelFilter === "all" ? "サイト訪問（全体）" : `サイト訪問（${selectedName}経由）`;
  const salesLabel = channelFilter === "all" ? "前売り購入（全体）" : `前売り購入（${selectedName}経由）`;
  const examples = useMemo(() => {
    if (!registrationGuidanceReleased || loadStatus !== "loaded" || loadedFacilityId !== facilityId || salesLoadedFacilityId !== facilityId || salesLoading || salesLoadError !== null || (adRecords.length === 0 && advanceTickets.length === 0)) return [];
    return buildAdSiteAccessExamples(rows);
  }, [adRecords.length, advanceTickets.length, facilityId, loadedFacilityId, loadStatus, registrationGuidanceReleased, rows, salesLoadError, salesLoadedFacilityId, salesLoading]);
  useEffect(() => { onExampleQuestionsChange?.(examples); return () => onExampleQuestionsChange?.([]); }, [examples, onExampleQuestionsChange]);
  return (
    <AdSiteAccessView
      channelFilter={channelFilter}
      chartData={chartData}
      onChannelFilterChange={setChannelFilter}
      lowestCostPerPurchase={lowestCostPerPurchase}
      rows={rows}
      salesLabel={salesLabel}
      sessionsLabel={sessionsLabel}
      totalSpend={totalSpend}
      visibleChannels={visibleChannels}
      guidance={registrationGuidanceReleased && facilitiesLoaded && (facilities.length === 0 || (facilityId !== "" && loadedFacilityId === facilityId && loadStatus === "loaded" && salesLoadedFacilityId === facilityId && !salesLoading && salesLoadError === null && adRecords.length === 0 && advanceTickets.length === 0)) ? { message: facilities.length === 0 ? "施設と広告・サイトアクセスを登録すると、広告費・サイト訪問・前売り購入の推移を表示できます。" : "広告・サイトアクセスを入力すると、広告費・サイト訪問・前売り購入の推移を表示できます。", action: canReadScreen({ role, releasedScreens: undefined, key: facilities.length === 0 ? "facility-registration" : "ad-site-access-input" }) ? { label: facilities.length === 0 ? "施設の登録" : "広告・サイトアクセスの入力", onClick: () => onOpen?.(facilities.length === 0 ? "facility-registration" : "ad-site-access-input") } : null } : null}
    />
  );
}
