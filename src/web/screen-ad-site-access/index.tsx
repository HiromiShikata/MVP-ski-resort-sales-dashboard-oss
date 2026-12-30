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

export default function AdSiteAccessScreen({
  facilityId,
  periodDays,
  registrationAction = null,
}: {
  facilityId: string;
  periodDays: number;
  registrationAction?: { label: string; onClick: () => void } | null;
}) {
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>("all");
  const { records: salesRecords } = useSalesRecordList(facilityId);
  const [adRecords, setAdRecords] = useState<RegisteredAdSiteAccess[]>([]);
  const [advanceTickets, setAdvanceTickets] = useState<
    RegisteredAdvanceTicket[]
  >([]);
  const [loadStatus, setLoadStatus] = useState<"loading" | "loaded" | "failed">("loading");
  useEffect(() => {
    if (!facilityId) {
      setAdRecords([]);
      setAdvanceTickets([]);
      setLoadStatus("loaded");
      return;
    }
    setLoadStatus("loading");
    const load = async () => {
      const [adResponse, ticketResponse] = await Promise.all([
        fetch(
          `${APP_BASE_PATH}/api/ad-site-access?facilityId=${encodeURIComponent(facilityId)}`,
          { credentials: "same-origin" },
        ),
        fetch(
          `${APP_BASE_PATH}/api/advance-tickets?facilityId=${encodeURIComponent(facilityId)}`,
          { credentials: "same-origin" },
        ),
      ]);
      const adBody = (await adResponse.json()) as {
        records?: RegisteredAdSiteAccess[];
      };
      const ticketBody = (await ticketResponse.json()) as {
        records?: RegisteredAdvanceTicket[];
      };
      setAdRecords(adBody.records ?? []);
      setAdvanceTickets(ticketBody.records ?? []);
      setLoadStatus("loaded");
    };
    void load().catch(() => {
      setAdRecords([]);
      setAdvanceTickets([]);
      setLoadStatus("failed");
    });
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
  const chartData: AdSiteAccessChartData[] = summaries.map((week) => ({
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
  })) as AdSiteAccessChartData[];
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
  return (
    <AdSiteAccessView
      channelFilter={channelFilter}
      chartData={chartData}
      lowestCostPerPurchase={lowestCostPerPurchase}
      onChannelFilterChange={setChannelFilter}
      rows={rows}
      salesLabel={
        channelFilter === "all"
          ? "前売り購入（全体）"
          : `前売り購入（${selectedName}経由）`
      }
      sessionsLabel={
        channelFilter === "all"
          ? "サイト訪問（全体）"
          : `サイト訪問（${selectedName}経由）`
      }
      totalSpend={totalSpend}
      visibleChannels={visibleChannels}
      registrationAction={registrationAction}
      isLoading={loadStatus === "loading"}
      hasLoadError={loadStatus === "failed"}
      hasRegisteredData={adRecords.length > 0 || advanceTickets.length > 0 || salesRecords.length > 0}
    />
  );
}
