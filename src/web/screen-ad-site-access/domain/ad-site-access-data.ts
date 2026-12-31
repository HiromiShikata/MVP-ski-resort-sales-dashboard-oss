export const adChannels = [
  { id: "google", name: "Google 広告" },
  { id: "yahoo", name: "Yahoo!広告" },
  { id: "meta", name: "Meta" },
  { id: "line", name: "LINE" },
  { id: "flyer", name: "チラシ" },
] as const;

export type AdChannelId = (typeof adChannels)[number]["id"];
export type ChannelFilter = "all" | AdChannelId;
export type RegisteredSales = { date: string; facilityId: string; salesYen: number };
export type RegisteredAdSiteAccess = {
  id?: string;
  facilityId: string;
  recordDate: string;
  channel: string;
  adCostYen: number | null;
  impressionCount: number | null;
  clickCount: number | null;
  siteSessionCount: number;
  advancePurchaseCount?: number | null;
};
export type RegisteredAdvanceTicket = { facilityId: string; purchaseDate: string; ticketCount: number };
export type ChannelWeekMetrics = { cost: number | null; impressions: number | null; clicks: number | null; siteVisits: number | null; advancePurchases?: number | null };
export type AdWeek = { label: string; channels: Record<AdChannelId, ChannelWeekMetrics>; organicSessions: number | null; organicAdvancePurchases: number | null };
export type ChannelRow = { channelId: AdChannelId; channelName: string; cost: number | null; impressions: number | null; clicks: number | null; siteVisits: number | null; advancePurchases: number | null; costPerPurchase: number | null };
export type WeekSummary = { label: string; spendByChannel: Record<AdChannelId, number | null>; totalSpend: number | null; sessions: number | null; advanceTicketSales: number | null };

function sumNullable(values: readonly (number | null)[]): number | null {
  const present = values.filter((value): value is number => value !== null);
  return present.length === 0 ? null : present.reduce((sum, value) => sum + value, 0);
}

export function weekCountForPeriod(periodDays: number): number { return Math.min(26, Math.max(1, Math.round(periodDays / 7))); }

export function buildAdWeeks(facilityId: string, periodDays: number, registeredSales: readonly RegisteredSales[] = [], adRecords: readonly RegisteredAdSiteAccess[] = [], advanceTickets: readonly RegisteredAdvanceTicket[] = []): AdWeek[] {
  const weekCount = weekCountForPeriod(periodDays);
  const sourceDates = [...adRecords.filter((record) => record.facilityId === facilityId).map((record) => record.recordDate), ...advanceTickets.filter((record) => record.facilityId === facilityId).map((record) => record.purchaseDate), ...registeredSales.filter((record) => record.facilityId === facilityId).map((record) => record.date)];
  const endDate = sourceDates.length === 0 ? null : Math.max(...sourceDates.map((date) => Date.parse(`${date}T00:00:00Z`)));
  return Array.from({ length: weekCount }, (_, weekIndex) => {
    const channels = Object.fromEntries(adChannels.map(({ id }) => [id, { cost: null, impressions: null, clicks: null, siteVisits: null, advancePurchases: null }])) as Record<AdChannelId, ChannelWeekMetrics>;
    const lastWeekAdjustment = weekCount > 1 && weekIndex === weekCount - 1 ? 86_400_000 : 0;
    const nextLastWeekAdjustment = weekCount > 1 && weekIndex === weekCount - 2 ? 86_400_000 : 0;
    const weekStart = endDate === null ? null : endDate - (weekCount - weekIndex) * 7 * 86_400_000 + lastWeekAdjustment;
    const weekEnd = endDate === null ? null : endDate - (weekCount - weekIndex - 1) * 7 * 86_400_000 + (weekIndex === weekCount - 1 ? 86_400_000 : nextLastWeekAdjustment);
    const inWeek = (date: string) => { const timestamp = Date.parse(`${date}T00:00:00Z`); return timestamp >= (weekStart ?? timestamp) && timestamp < (weekEnd ?? timestamp); };
    const matchingAds = adRecords.filter((record) => record.facilityId === facilityId && inWeek(record.recordDate));
    for (const { id } of adChannels) {
      const records = matchingAds.filter((record) => record.channel === id);
      channels[id] = { cost: sumNullable(records.map((record) => record.adCostYen)), impressions: sumNullable(records.map((record) => record.impressionCount)), clicks: sumNullable(records.map((record) => record.clickCount)), siteVisits: sumNullable(records.map((record) => record.siteSessionCount)), advancePurchases: sumNullable(records.map((record) => record.advancePurchaseCount ?? null)) };
    }
    const organic = matchingAds.filter((record) => record.channel === "organic");
    const purchases = sumNullable(advanceTickets.filter((record) => record.facilityId === facilityId && inWeek(record.purchaseDate)).map((record) => record.ticketCount));
    return { label: `第${weekIndex + 1}週`, channels, organicSessions: sumNullable(organic.map((record) => record.siteSessionCount)), organicAdvancePurchases: purchases };
  });
}

export function costPerPurchase(cost: number | null, advancePurchases: number | null): number | null {
  return cost !== null && advancePurchases !== null && advancePurchases > 0 ? Math.round(cost / advancePurchases) : null;
}

export function buildChannelRows(weeks: readonly AdWeek[], filter: ChannelFilter): ChannelRow[] {
  return adChannels.filter(({ id }) => filter === "all" || filter === id).map(({ id, name }) => {
    const advancePurchases = sumNullable(weeks.map((week) => week.channels[id].advancePurchases ?? null));
    // Cost per purchase divides only the cost of the weeks whose purchase count is registered, so an unregistered week does not lower the ratio.
    const costOfWeeksWithCount = sumNullable(weeks.map((week) => (week.channels[id].advancePurchases ?? null) === null ? null : week.channels[id].cost));
    return {
      channelId: id,
      channelName: name,
      cost: sumNullable(weeks.map((week) => week.channels[id].cost)),
      impressions: sumNullable(weeks.map((week) => week.channels[id].impressions)),
      clicks: sumNullable(weeks.map((week) => week.channels[id].clicks)),
      siteVisits: sumNullable(weeks.map((week) => week.channels[id].siteVisits)),
      advancePurchases,
      costPerPurchase: costPerPurchase(costOfWeeksWithCount, advancePurchases),
    };
  });
}

export function summarizeWeeks(weeks: readonly AdWeek[], filter: ChannelFilter): WeekSummary[] {
  return [...weeks].reverse().map((week) => {
    const selected = adChannels.filter(({ id }) => filter === "all" || filter === id).map(({ id }) => id);
    const spendByChannel = Object.fromEntries(adChannels.map(({ id }) => [id, selected.includes(id) ? week.channels[id].cost : null])) as Record<AdChannelId, number | null>;
    const totalSpend = sumNullable(selected.map((id) => week.channels[id].cost));
    const paidVisits = selected.map((id) => week.channels[id].siteVisits);
    const sessions = filter === "all" ? sumNullable([...paidVisits, week.organicSessions]) : sumNullable(paidVisits);
    return { label: week.label, spendByChannel, totalSpend, sessions, advanceTicketSales: filter === "all" ? week.organicAdvancePurchases : null };
  });
}
