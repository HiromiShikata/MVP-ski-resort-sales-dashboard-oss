export const adChannels = [
  { id: "google", name: "Google 広告" },
  { id: "yahoo", name: "Yahoo!広告" },
  { id: "meta", name: "Meta" },
  { id: "line", name: "LINE" },
  { id: "flyer", name: "チラシ" },
] as const;

export type AdChannelId = (typeof adChannels)[number]["id"];
export type ChannelFilter = "all" | AdChannelId;
export type RegisteredSales = {
  date: string;
  facilityId: string;
  salesYen: number;
};
export type RegisteredAdSiteAccess = {
  facilityId: string;
  recordDate: string;
  adCostYen: number;
  impressionCount: number;
  clickCount: number;
  siteSessionCount: number;
};
export type RegisteredAdvanceTicket = {
  facilityId: string;
  purchaseDate: string;
  ticketCount: number;
};

export type ChannelWeekMetrics = {
  cost: number | null;
  impressions: number | null;
  clicks: number | null;
  siteVisits: number | null;
  advancePurchases: number | null;
};

export type AdWeek = {
  label: string;
  channels: Record<AdChannelId, ChannelWeekMetrics>;
  organicSessions: number | null;
  organicAdvancePurchases: number | null;
};

export type ChannelRow = {
  channelId: AdChannelId;
  channelName: string;
  cost: number | null;
  impressions: number | null;
  clicks: number | null;
  siteVisits: number | null;
  advancePurchases: number | null;
  costPerPurchase: number | null;
};

export type WeekSummary = {
  label: string;
  spendByChannel: Record<AdChannelId, number | null>;
  totalSpend: number | null;
  sessions: number | null;
  advanceTicketSales: number | null;
};

type ChannelMetricTotals = Omit<
  ChannelRow,
  "channelId" | "channelName" | "costPerPurchase"
>;

export function weekCountForPeriod(periodDays: number): number {
  return Math.min(26, Math.max(1, Math.round(periodDays / 7)));
}

export function buildAdWeeks(
  facilityId: string,
  periodDays: number,
  registeredSales: readonly RegisteredSales[] = [],
  adRecords: readonly RegisteredAdSiteAccess[] = [],
  advanceTickets: readonly RegisteredAdvanceTicket[] = [],
): AdWeek[] {
  const weekCount = weekCountForPeriod(periodDays);
  const sourceDates = [
    ...adRecords
      .filter((record) => record.facilityId === facilityId)
      .map((record) => record.recordDate),
    ...advanceTickets
      .filter((record) => record.facilityId === facilityId)
      .map((record) => record.purchaseDate),
    ...registeredSales
      .filter((record) => record.facilityId === facilityId)
      .map((record) => record.date),
  ];
  const endDate =
    sourceDates.length === 0
      ? null
      : Math.max(...sourceDates.map((date) => Date.parse(`${date}T00:00:00Z`)));
  return Array.from({ length: weekCount }, (_, weekIndex) => {
    const channels = Object.fromEntries(
      adChannels.map(({ id }) => [
        id,
        {
          cost: null,
          impressions: null,
          clicks: null,
          siteVisits: null,
          advancePurchases: null,
        },
      ]),
    ) as Record<AdChannelId, ChannelWeekMetrics>;
    const lastWeekAdjustment =
      weekCount > 1 && weekIndex === weekCount - 1 ? 86_400_000 : 0;
    const nextLastWeekAdjustment =
      weekCount > 1 && weekIndex === weekCount - 2 ? 86_400_000 : 0;
    const weekStart =
      endDate === null
        ? null
        : endDate -
          (weekCount - weekIndex) * 7 * 86_400_000 +
          lastWeekAdjustment;
    const weekEnd =
      endDate === null
        ? null
        : endDate -
          (weekCount - weekIndex - 1) * 7 * 86_400_000 +
          (weekIndex === weekCount - 1 ? 86_400_000 : nextLastWeekAdjustment);
    const inWeek = (date: string) => {
      const timestamp = Date.parse(`${date}T00:00:00Z`);
      return (
        timestamp >= (weekStart ?? timestamp) &&
        timestamp < (weekEnd ?? timestamp)
      );
    };
    const matchingAds = adRecords.filter(
      (record) => record.facilityId === facilityId && inWeek(record.recordDate),
    );
    if (matchingAds.length > 0)
      channels.google = {
        cost: matchingAds.reduce((sum, record) => sum + record.adCostYen, 0),
        impressions: matchingAds.reduce(
          (sum, record) => sum + record.impressionCount,
          0,
        ),
        clicks: matchingAds.reduce((sum, record) => sum + record.clickCount, 0),
        siteVisits: matchingAds.reduce(
          (sum, record) => sum + record.siteSessionCount,
          0,
        ),
        advancePurchases: null,
      };
    const purchases = advanceTickets
      .filter(
        (record) =>
          record.facilityId === facilityId && inWeek(record.purchaseDate),
      )
      .reduce((sum, record) => sum + record.ticketCount, 0);
    return {
      label: `第${weekIndex + 1}週`,
      channels,
      organicSessions: null,
      organicAdvancePurchases: purchases === 0 ? null : purchases,
    };
  });
}

export function costPerPurchase(
  cost: number | null,
  advancePurchases: number | null,
): number | null {
  return cost !== null && advancePurchases !== null && advancePurchases > 0
    ? Math.round(cost / advancePurchases)
    : null;
}

export function buildChannelRows(
  weeks: readonly AdWeek[],
  filter: ChannelFilter,
): ChannelRow[] {
  return adChannels
    .filter(({ id }) => filter === "all" || filter === id)
    .map(({ id, name }) => {
      const totals = weeks.reduce<ChannelMetricTotals>(
        (sum, week) => {
          const metrics = week.channels[id];
          return {
            cost:
              sum.cost === null || metrics.cost === null
                ? null
                : sum.cost + metrics.cost,
            impressions:
              sum.impressions === null || metrics.impressions === null
                ? null
                : sum.impressions + metrics.impressions,
            clicks:
              sum.clicks === null || metrics.clicks === null
                ? null
                : sum.clicks + metrics.clicks,
            siteVisits:
              sum.siteVisits === null || metrics.siteVisits === null
                ? null
                : sum.siteVisits + metrics.siteVisits,
            advancePurchases:
              sum.advancePurchases === null || metrics.advancePurchases === null
                ? null
                : sum.advancePurchases + metrics.advancePurchases,
          };
        },
        {
          cost: 0,
          impressions: 0,
          clicks: 0,
          siteVisits: 0,
          advancePurchases: 0,
        },
      );
      return {
        channelId: id,
        channelName: name,
        ...totals,
        costPerPurchase: costPerPurchase(totals.cost, totals.advancePurchases),
      };
    });
}

export function summarizeWeeks(
  weeks: readonly AdWeek[],
  filter: ChannelFilter,
): WeekSummary[] {
  return weeks.map((week) => {
    const selected = adChannels
      .filter(({ id }) => filter === "all" || filter === id)
      .map(({ id }) => id);
    const spendByChannel = Object.fromEntries(
      adChannels.map(({ id }) => [
        id,
        selected.includes(id) ? week.channels[id].cost : null,
      ]),
    ) as Record<AdChannelId, number | null>;
    const selectedCosts = selected.map((id) => week.channels[id].cost);
    const totalSpend = selectedCosts.some((value) => value === null)
      ? null
      : selectedCosts.reduce<number>((sum, value) => sum + (value ?? 0), 0);
    const adVisits = selected.map((id) => week.channels[id].siteVisits);
    const sessions = adVisits.some((value) => value === null)
      ? null
      : filter === "all" && week.organicSessions === null
        ? null
        : adVisits.reduce<number>((sum, value) => sum + (value ?? 0), 0) +
          (filter === "all" ? (week.organicSessions ?? 0) : 0);
    const advanceTicketSales =
      filter === "all" ? week.organicAdvancePurchases : null;
    return {
      label: week.label,
      spendByChannel,
      totalSpend,
      sessions,
      advanceTicketSales,
    };
  });
}
