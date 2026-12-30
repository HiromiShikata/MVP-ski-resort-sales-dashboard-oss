import { useEffect, useMemo, useState } from "react";
import { APP_BASE_PATH } from "../../shared/app-path";
import { AdvanceTicketLeadTimeView } from "./adapter/presentation/AdvanceTicketLeadTimeView";
import { buildAdvanceTicketLeadTimeData } from "./domain/advanceTicketLeadTimeData";

export default function AdvanceTicketLeadTimeScreen({
  facilityId,
  periodDays,
  registrationAction = null,
}: {
  facilityId: string;
  periodDays: number;
  registrationAction?: { label: string; onClick: () => void } | null;
}) {
  const [records, setRecords] = useState<
    Parameters<typeof buildAdvanceTicketLeadTimeData>[2]
  >([]);
  const [loadStatus, setLoadStatus] = useState<"loading" | "loaded" | "failed">("loading");
  useEffect(() => {
    if (!facilityId) {
      setRecords([]);
      setLoadStatus("loaded");
      return;
    }
    setLoadStatus("loading");
    void fetch(
      `${APP_BASE_PATH}/api/advance-tickets?facilityId=${encodeURIComponent(facilityId)}`,
      { credentials: "same-origin" },
    )
      .then((response) => response.json())
      .then((body: { records?: Parameters<typeof buildAdvanceTicketLeadTimeData>[2] }) => {
        setRecords(body.records ?? []);
        setLoadStatus("loaded");
      })
      .catch(() => {
        setRecords([]);
        setLoadStatus("failed");
      });
  }, [facilityId]);
  const data = useMemo(
    () => buildAdvanceTicketLeadTimeData(facilityId, periodDays, records),
    [facilityId, periodDays, records],
  );
  return <AdvanceTicketLeadTimeView data={data} registrationAction={registrationAction} isLoading={loadStatus === "loading"} hasLoadError={loadStatus === "failed"} />;
}
