import { useEffect, useMemo, useState } from "react";
import { APP_BASE_PATH } from "../../shared/app-path";
import { AdvanceTicketLeadTimeView } from "./adapter/presentation/AdvanceTicketLeadTimeView";
import { buildAdvanceTicketLeadTimeData } from "./domain/advanceTicketLeadTimeData";
import type { WebFacility } from "../domain/facility";
import type { Role } from "../../domain/auth/permission";
import { canReadScreen } from "../home/domain/screen-access";

export default function AdvanceTicketLeadTimeScreen({
  facilityId,
  periodDays,
  facilities = [], facilitiesLoaded = false, onOpen, onExampleQuestionsChange, role,
}: {
  facilityId: string;
  periodDays: number;
  facilities?: WebFacility[]; facilitiesLoaded?: boolean; onOpen?: (screen: import("../home/domain/screens").ScreenKey) => void; onExampleQuestionsChange?: (questions: readonly string[]) => void; role?: Role;
}) {
  const [records, setRecords] = useState<
    NonNullable<Parameters<typeof buildAdvanceTicketLeadTimeData>[2]>
  >([]);
  const [loadStatus, setLoadStatus] = useState<"loading" | "loaded" | "failed">("loading");
  const [loadedFacilityId, setLoadedFacilityId] = useState<string | null>(null);
  useEffect(() => {
    if (!facilityId) {
      setRecords([]);
      setLoadStatus("loading");
      setLoadedFacilityId(null);
      return;
    }
    setLoadStatus("loading");
    const controller = new AbortController();
    void fetch(
      `${APP_BASE_PATH}/api/advance-tickets?facilityId=${encodeURIComponent(facilityId)}`,
      { credentials: "same-origin", signal: controller.signal },
    )
      .then((response) => response.ok ? response.json() : Promise.reject(new Error(String(response.status))))
      .then((body: { records?: Parameters<typeof buildAdvanceTicketLeadTimeData>[2] }) => {
        setRecords(body.records ?? []);
        setLoadStatus("loaded");
        setLoadedFacilityId(facilityId);
      })
      .catch(() => {
        setRecords([]);
        setLoadedFacilityId(facilityId);
        if (!controller.signal.aborted) setLoadStatus("failed");
      });
    return () => controller.abort();
  }, [facilityId]);
  const data = useMemo(
    () => buildAdvanceTicketLeadTimeData(facilityId, periodDays, records),
    [facilityId, periodDays, records],
  );
  const examples = useMemo(() => {
    if (records.length === 0 || loadStatus !== "loaded" || loadedFacilityId !== facilityId) return [];
    const bucket = data.buckets.find((item) => item.sharePercent !== null);
    const point = data.cumulative.find((item) => item.thisSeasonTickets !== null || item.lastSeasonTickets !== null);
    if (!bucket || !point) return [];
    const share = bucket.sharePercent === null ? "" : `${bucket.sharePercent}%`;
    const current = point.thisSeasonTickets === null ? "" : point.thisSeasonTickets.toLocaleString("ja-JP");
    const previous = point.lastSeasonTickets === null ? "" : point.lastSeasonTickets.toLocaleString("ja-JP");
    return [
      `「${bucket.label}」の「${share}」について教えて`,
      `「今シーズン」の「${current}枚」について教えて`,
      `「昨年」の「${previous}枚」について教えて`,
    ];
  }, [data, facilityId, loadStatus, loadedFacilityId, records.length]);
  useEffect(() => { onExampleQuestionsChange?.(examples); return () => onExampleQuestionsChange?.([]); }, [examples, onExampleQuestionsChange]);
  const emptyFacilities = facilitiesLoaded && facilities.length === 0;
  const actionTarget = emptyFacilities ? "facility-registration" : "advance-ticket-input";
  const action = canReadScreen({ role, releasedScreens: undefined, key: actionTarget }) ? { label: emptyFacilities ? "施設の登録" : "前売り券の入力", onClick: () => onOpen?.(actionTarget) } : null;
  const guidance = facilitiesLoaded && (emptyFacilities || (facilityId !== "" && loadedFacilityId === facilityId && loadStatus === "loaded" && records.length === 0)) ? { message: emptyFacilities ? "施設と前売り券の販売を登録すると、利用日の何日前に売れたかを表示できます。" : "前売り券の販売を入力すると、利用日の何日前に売れたかを表示できます。", action } : null;
  return <AdvanceTicketLeadTimeView data={data} guidance={guidance} />;
}
