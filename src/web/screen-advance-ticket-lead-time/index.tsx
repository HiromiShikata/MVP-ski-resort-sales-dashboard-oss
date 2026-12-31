import { useEffect, useMemo, useState } from "react";
import { APP_BASE_PATH } from "../../shared/app-path";
import { AdvanceTicketLeadTimeView } from "./adapter/presentation/AdvanceTicketLeadTimeView";
import { buildAdvanceTicketLeadTimeData } from "./domain/advanceTicketLeadTimeData";
import { buildAdvanceTicketLeadTimeExamples } from "./domain/advance-ticket-lead-time-examples";
import type { WebFacility } from "../domain/facility";
import type { Role } from "../../domain/auth/permission";
import { canReadScreen } from "../home/domain/screen-access";

export default function AdvanceTicketLeadTimeScreen({
  facilityId,
  periodDays,
  facilities = [], facilitiesLoaded = false, onOpen, onExampleQuestionsChange, role, registrationGuidanceReleased = false,
}: {
  facilityId: string;
  periodDays: number;
  facilities?: WebFacility[]; facilitiesLoaded?: boolean; onOpen?: (screen: import("../home/domain/screens").ScreenKey) => void; onExampleQuestionsChange?: (questions: readonly string[]) => void; role?: Role; registrationGuidanceReleased?: boolean;
}) {
  const [records, setRecords] = useState<
    NonNullable<Parameters<typeof buildAdvanceTicketLeadTimeData>[2]>
  >([]);
  const [loadStatus, setLoadStatus] = useState<"loading" | "loaded" | "failed">("loading");
  const [loadedFacilityId, setLoadedFacilityId] = useState<string | null>(null);
  const [trackedFacilityId, setTrackedFacilityId] = useState(facilityId);
  if (trackedFacilityId !== facilityId) {
    setTrackedFacilityId(facilityId);
    setLoadStatus("loading");
    if (!facilityId) {
      setRecords([]);
      setLoadedFacilityId(null);
    }
  }
  useEffect(() => {
    if (!facilityId) return;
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
    if (!registrationGuidanceReleased || records.length === 0 || loadStatus !== "loaded" || loadedFacilityId !== facilityId) return [];
    return buildAdvanceTicketLeadTimeExamples(data);
  }, [data, facilityId, loadStatus, loadedFacilityId, records.length, registrationGuidanceReleased]);
  useEffect(() => { onExampleQuestionsChange?.(examples); return () => onExampleQuestionsChange?.([]); }, [examples, onExampleQuestionsChange]);
  const emptyFacilities = facilitiesLoaded && facilities.length === 0;
  const actionTarget = emptyFacilities ? "facility-registration" : "advance-ticket-input";
  const action = canReadScreen({ role, releasedScreens: undefined, key: actionTarget }) ? { label: emptyFacilities ? "施設の登録" : "前売り券の入力", onClick: () => onOpen?.(actionTarget) } : null;
  const guidance = registrationGuidanceReleased && facilitiesLoaded && (emptyFacilities || (facilityId !== "" && loadedFacilityId === facilityId && loadStatus === "loaded" && records.length === 0)) ? { message: emptyFacilities ? "施設と前売り券の販売を登録すると、利用日の何日前に売れたかを表示できます。" : "前売り券の販売を入力すると、利用日の何日前に売れたかを表示できます。", action } : null;
  return <AdvanceTicketLeadTimeView data={data} guidance={guidance} />;
}
