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
import type { WebFacility } from "../domain/facility";
import type { Role } from "../../domain/auth/permission";
import { canReadScreen } from "../home/domain/screen-access";

export default function AdSiteAccessScreen({
  facilityId,
  periodDays,
  facilities = [], facilitiesLoaded = false, onOpen, onExampleQuestionsChange, role,
}: {
  facilityId: string;
  periodDays: number;
  facilities?: WebFacility[]; facilitiesLoaded?: boolean; onOpen?: (screen: import("../home/domain/screens").ScreenKey) => void; onExampleQuestionsChange?: (questions: readonly string[]) => void; role?: Role;
}) {
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>("all");
  const { records: salesRecords, loadedFacilityId: salesLoadedFacilityId, isLoading: salesLoading, loadError: salesLoadError } = useSalesRecordList(facilityId);
  const [adRecords, setAdRecords] = useState<RegisteredAdSiteAccess[]>([]);
  const [advanceTickets, setAdvanceTickets] = useState<
    RegisteredAdvanceTicket[]
  >([]);
  const [loadStatus, setLoadStatus] = useState<"loading" | "loaded" | "failed">("loading");
  const [loadedFacilityId, setLoadedFacilityId] = useState<string | null>(null);
  useEffect(() => {
    if (!facilityId) {
      setAdRecords([]);
      setAdvanceTickets([]);
      setLoadStatus("loading");
      setLoadedFacilityId(null);
      return;
    }
    setLoadStatus("loading");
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
  const visibleChannels = adChannels.filter(
    ({ id }) => channelFilter === "all" || channelFilter === id,
  );
  const totalSpend = summaries.some((week) => week.totalSpend === null)
    ? null
    : summaries.reduce((sum, week) => sum + (week.totalSpend ?? 0), 0);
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
  const lowestCostPerPurchase = rows.reduce<number | null>(
    (lowest, row) =>
      row.costPerPurchase !== null &&
      (lowest === null || row.costPerPurchase < lowest)
        ? row.costPerPurchase
        : lowest,
    null,
  );
  const selectedName =
    adChannels.find((option) => option.id === channelFilter)?.name ?? "";
  const sessionsLabel = channelFilter === "all" ? "サイト訪問（全体）" : `サイト訪問（${selectedName}経由）`;
  const salesLabel = channelFilter === "all" ? "前売り購入（全体）" : `前売り購入（${selectedName}経由）`;
  const examples = useMemo(() => {
    if (loadStatus !== "loaded" || loadedFacilityId !== facilityId || salesLoadedFacilityId !== facilityId || salesLoading || salesLoadError !== null || (adRecords.length === 0 && advanceTickets.length === 0)) return [];
    const row = rows.find((item) => item.cost !== null || item.siteVisits !== null || item.advancePurchases !== null);
    if (!row) return [];
    const numberFormat = new Intl.NumberFormat("ja-JP");
    const cost = row.cost === null ? "" : `¥${numberFormat.format(row.cost)}`;
    const visits = row.siteVisits === null ? "" : numberFormat.format(row.siteVisits);
    const purchases = row.advancePurchases === null ? "" : numberFormat.format(row.advancePurchases);
    return [
      `「費用」の「${cost}」について教えて`,
      `「サイト訪問」の「${visits}」について教えて`,
      `「前売り購入」の「${purchases}」について教えて`,
    ];
  }, [adRecords.length, advanceTickets.length, facilityId, loadedFacilityId, loadStatus, rows, salesLoadError, salesLoadedFacilityId, salesLoading]);
  useEffect(() => { onExampleQuestionsChange?.(examples); return () => onExampleQuestionsChange?.([]); }, [examples, onExampleQuestionsChange]);
  return (
    <AdSiteAccessView
      channelFilter={channelFilter}
      chartData={chartData}
      lowestCostPerPurchase={lowestCostPerPurchase}
      onChannelFilterChange={setChannelFilter}
      rows={rows}
      salesLabel={salesLabel}
      sessionsLabel={sessionsLabel}
      totalSpend={totalSpend}
      visibleChannels={visibleChannels}
      guidance={facilitiesLoaded && (facilities.length === 0 || (facilityId !== "" && loadedFacilityId === facilityId && loadStatus === "loaded" && adRecords.length === 0 && advanceTickets.length === 0)) ? { message: facilities.length === 0 ? "施設と広告・サイトアクセスを登録すると、広告費・サイト訪問・前売り購入の推移を表示できます。" : "広告・サイトアクセスを入力すると、広告費・サイト訪問・前売り購入の推移を表示できます。", action: canReadScreen({ role, releasedScreens: undefined, key: facilities.length === 0 ? "facility-registration" : "ad-site-access-input" }) ? { label: facilities.length === 0 ? "施設の登録" : "広告・サイトアクセスの入力", onClick: () => onOpen?.(facilities.length === 0 ? "facility-registration" : "ad-site-access-input") } : null } : null}
    />
  );
}
