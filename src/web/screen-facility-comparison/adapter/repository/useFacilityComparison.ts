import { useEffect, useMemo, useState } from "react";
import type { FacilityComparison } from "../../domain/facility-comparison";
import { facilityComparisonAggregate, type RegisteredAdvanceTicket } from "./facility-comparison-aggregation";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import type { WebFacility } from "../../../domain/facility";

type RegisteredSales = { date: string; facilityId: string; category: string; salesYen: number; visitorCount: number | null };
type ResponseLike = { ok: boolean; status: number; json(): Promise<unknown> };
type JsonFetch = (url: string) => Promise<ResponseLike>;

/** `advanceTicketUnavailableFacilityIds` lists the facilities whose advance tickets the user may not read (HTTP 403). */
export type FacilityComparisonRecords = {
  records: RegisteredSales[];
  advanceTickets: RegisteredAdvanceTicket[];
  advanceTicketUnavailableFacilityIds: string[];
};

/**
 * Reads the sales records and advance tickets of every visible facility. Each request is checked by the server
 * against the facility access rules, so a facility the user cannot see is never returned.
 */
export async function loadFacilityComparisonRecords(
  facilityIds: readonly string[],
  fetchJson: JsonFetch = (url) => fetch(url, { credentials: "same-origin" }),
): Promise<FacilityComparisonRecords> {
  const loaded = await Promise.all(facilityIds.map(async (facilityId) => {
    const query = `facilityId=${encodeURIComponent(facilityId)}`;
    const [salesResponse, ticketResponse] = await Promise.all([
      fetchJson(`${APP_BASE_PATH}/api/sales-records?${query}`),
      fetchJson(`${APP_BASE_PATH}/api/advance-tickets?${query}`),
    ]);
    if (!salesResponse.ok) throw new Error(`売上の読み込みに失敗しました（HTTP ${salesResponse.status}）`);
    const sales = (await salesResponse.json()) as { records: RegisteredSales[] };
    if (ticketResponse.status === 403) return { facilityId, records: sales.records, advanceTickets: [], advanceTicketUnavailable: true };
    if (!ticketResponse.ok) throw new Error(`前売り券の読み込みに失敗しました（HTTP ${ticketResponse.status}）`);
    const tickets = (await ticketResponse.json()) as { records: { facilityId: string; usageDate: string; amountYen: number }[] };
    return {
      facilityId,
      records: sales.records,
      advanceTickets: tickets.records.map((ticket) => ({ facilityId: ticket.facilityId, usageDate: ticket.usageDate, amountYen: ticket.amountYen })),
      advanceTicketUnavailable: false,
    };
  }));
  return {
    records: loaded.flatMap((entry) => entry.records),
    advanceTickets: loaded.flatMap((entry) => entry.advanceTickets),
    advanceTicketUnavailableFacilityIds: loaded.filter((entry) => entry.advanceTicketUnavailable).map((entry) => entry.facilityId),
  };
}

export type FacilityComparisonState = FacilityComparisonRecords & { isLoading: boolean; loadError: string | null; loadedFacilityId: string | null };

/**
 * Loads the sales records and advance tickets of every visible facility, once for each selected facility.
 * An empty selection needs no records, because the comparison for it is computed from none.
 */
export function useFacilityComparisonState(facilityId: string, facilities: readonly WebFacility[] = []): FacilityComparisonState {
  const [state, setState] = useState<FacilityComparisonState>({ records: [], advanceTickets: [], advanceTicketUnavailableFacilityIds: [], isLoading: true, loadError: null, loadedFacilityId: null });
  const facilityIdsKey = JSON.stringify(facilities.map((facility) => facility.id));
  useEffect(() => {
    if (facilityId === "") {
      setState({ records: [], advanceTickets: [], advanceTicketUnavailableFacilityIds: [], isLoading: false, loadError: null, loadedFacilityId: null });
      return;
    }
    let isCurrent = true;
    setState((previous) => ({ ...previous, isLoading: true }));
    const facilityIds = JSON.parse(facilityIdsKey) as string[];
    loadFacilityComparisonRecords(facilityIds)
      .then((loaded) => {
        if (isCurrent) setState({ ...loaded, isLoading: false, loadError: null, loadedFacilityId: facilityId });
      })
      .catch((error: unknown) => {
        if (isCurrent) setState({ records: [], advanceTickets: [], advanceTicketUnavailableFacilityIds: [], isLoading: false, loadError: error instanceof Error ? error.message : "登録済みの売上を読み込めませんでした", loadedFacilityId: facilityId });
      });
    return () => {
      isCurrent = false;
    };
  }, [facilityId, facilityIdsKey]);
  return state;
}

export function useFacilityComparison(facilityId: string, periodDays: number, facilities?: readonly WebFacility[]): FacilityComparison | null {
  const { records, advanceTickets, advanceTicketUnavailableFacilityIds, isLoading } = useFacilityComparisonState(facilityId, facilities);
  return useMemo(
    () => (isLoading ? null : facilityComparisonAggregate(facilityId, periodDays, records, facilities, advanceTickets, advanceTicketUnavailableFacilityIds)),
    [facilityId, periodDays, records, advanceTickets, advanceTicketUnavailableFacilityIds, facilities, isLoading],
  );
}
