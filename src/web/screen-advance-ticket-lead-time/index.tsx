import { useEffect, useMemo, useState } from "react";
import { APP_BASE_PATH } from "../../shared/app-path";
import { AdvanceTicketLeadTimeView } from "./adapter/presentation/AdvanceTicketLeadTimeView";
import { buildAdvanceTicketLeadTimeData } from "./domain/advanceTicketLeadTimeData";
import type { WebFacility } from "../domain/facility";
import type { Role } from "../../domain/auth/permission";
import { canReadScreen } from "../home/domain/screen-access";
import { buildAiQuestionExamples } from "../ai-question/domain/ai-question-examples";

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
    Parameters<typeof buildAdvanceTicketLeadTimeData>[2]
  >([]);
  const [loadStatus, setLoadStatus] = useState<"loading" | "loaded" | "failed">("loading");
  useEffect(() => {
    if (!facilityId) {
      setRecords([]);
      setLoadStatus("loading");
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
      })
      .catch(() => {
        setRecords([]);
        if (!controller.signal.aborted) setLoadStatus("failed");
      });
    return () => controller.abort();
  }, [facilityId]);
  const data = useMemo(
    () => buildAdvanceTicketLeadTimeData(facilityId, periodDays, records ?? []),
    [facilityId, periodDays, records],
  );
  const examples = useMemo(() => (records ?? []).length === 0 ? [] : buildAiQuestionExamples("advance-ticket-lead-time", [
    { label: "8日以上前", value: `${data.buckets[0]?.sharePercent ?? "—"}%` },
    { label: "今シーズン", value: `${data.cumulative[0]?.thisSeasonTickets ?? "—"}枚` },
    { label: "昨年", value: `${data.cumulative[0]?.lastSeasonTickets ?? "—"}枚` },
  ]), [records, data]);
  useEffect(() => { onExampleQuestionsChange?.(examples); return () => onExampleQuestionsChange?.([]); }, [examples, onExampleQuestionsChange]);
  const emptyFacilities = facilitiesLoaded && facilities.length === 0;
  const action = canReadScreen({ role, releasedScreens: undefined, key: emptyFacilities ? "facility-registration" : "advance-ticket-input" }) ? { label: emptyFacilities ? "施設の登録" : "前売り券の入力", onClick: () => onOpen?.(emptyFacilities ? "facility-registration" : "advance-ticket-input") } : null;
  return <AdvanceTicketLeadTimeView data={data} showGuidance={facilitiesLoaded && loadStatus === "loaded" && (emptyFacilities || (records ?? []).length === 0)} guidanceMessage={emptyFacilities ? "施設と前売り券の販売を登録すると、利用日の何日前に売れたかを表示できます。" : "前売り券の販売を入力すると、利用日の何日前に売れたかを表示できます。"} registrationAction={action} isLoading={loadStatus === "loading"} hasLoadError={loadStatus === "failed"} />;
}
