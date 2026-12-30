import { useCallback, useEffect, useRef, useState } from "react";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import type { RegisteredRecord } from "../../domain/sales-registration";

export type SalesRecordListState = {
  records: RegisteredRecord[];
  loadError: string | null;
};

async function readErrorLines(response: Response): Promise<string[]> {
  const body: unknown = await response.json().catch(() => null);
  if (typeof body === "object" && body !== null) {
    const messages = (body as Record<string, unknown>).messages;
    if (Array.isArray(messages) && messages.every((item) => typeof item === "string")) return messages;
  }
  return [`登録に失敗しました（HTTP ${response.status}）`];
}

export function useSalesRecordList(facilityId: string): SalesRecordListState & { isLoading: boolean; reload: () => Promise<void> } {
  const [records, setRecords] = useState<RegisteredRecord[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadedFacilityId, setLoadedFacilityId] = useState<string | null>(null);
  const requestId = useRef(0);

  const reload = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setLoadedFacilityId(null);
    if (!facilityId) {
      setRecords([]);
      setLoadError(null);
      setIsLoading(true);
      return;
    }
    const controller = new AbortController();
    setRecords([]);
    setLoadError(null);
    setIsLoading(true);
    try {
      const response = await fetch(`${APP_BASE_PATH}/api/sales-records?facilityId=${encodeURIComponent(facilityId)}`, {
        credentials: "same-origin", signal: controller.signal,
      });
      if (!response.ok) {
        if (currentRequestId !== requestId.current) return;
        setLoadError((await readErrorLines(response)).join(" "));
        setIsLoading(false);
        return;
      }
      const body = (await response.json()) as { records: RegisteredRecord[] };
      if (currentRequestId !== requestId.current) return;
      setRecords(body.records);
      setLoadedFacilityId(facilityId);
      setLoadError(null);
      setIsLoading(false);
    } catch {
      if (!controller.signal.aborted && currentRequestId === requestId.current) {
        setIsLoading(false);
        setLoadError("登録済みの売上を読み込めませんでした");
      }
    }
  }, [facilityId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { records: loadedFacilityId === facilityId ? records : [], loadError: loadedFacilityId === facilityId ? loadError : null, isLoading: isLoading || loadedFacilityId !== facilityId, reload };
}
