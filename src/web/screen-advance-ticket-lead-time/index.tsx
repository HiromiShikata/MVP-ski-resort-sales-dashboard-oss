import { useEffect, useMemo, useState } from "react";
import { APP_BASE_PATH } from "../../shared/app-path";
import { AdvanceTicketLeadTimeView } from "./adapter/presentation/AdvanceTicketLeadTimeView";
import { buildAdvanceTicketLeadTimeData } from "./domain/advanceTicketLeadTimeData";

export default function AdvanceTicketLeadTimeScreen({
  facilityId,
  periodDays,
}: {
  facilityId: string;
  periodDays: number;
}) {
  const [records, setRecords] = useState<
    Parameters<typeof buildAdvanceTicketLeadTimeData>[2]
  >([]);
  useEffect(() => {
    if (!facilityId) {
      setRecords([]);
      return;
    }
    void fetch(
      `${APP_BASE_PATH}/api/advance-tickets?facilityId=${encodeURIComponent(facilityId)}`,
      { credentials: "same-origin" },
    )
      .then((response) => response.json())
      .then(
        (body: {
          records?: Parameters<typeof buildAdvanceTicketLeadTimeData>[2];
        }) => setRecords(body.records ?? []),
      )
      .catch(() => setRecords([]));
  }, [facilityId]);
  const data = useMemo(
    () => buildAdvanceTicketLeadTimeData(facilityId, periodDays, records),
    [facilityId, periodDays, records],
  );
  return <AdvanceTicketLeadTimeView data={data} />;
}
