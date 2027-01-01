import { useCallback, useEffect, useState } from "react";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import type { RegisteredRecord } from "../../domain/sales-registration";

export type SalesRecordListState = {
  records: RegisteredRecord[];
  loadError: string | null;
};

type SalesRecordsResult =
  | { ok: true; records: RegisteredRecord[] }
  | { ok: false; message: string };

async function readErrorLines(response: Response): Promise<string[]> {
  const body: unknown = await response.json().catch(() => null);
  if (typeof body === "object" && body !== null) {
    const messages = (body as Record<string, unknown>).messages;
    if (Array.isArray(messages) && messages.every((item) => typeof item === "string")) return messages;
  }
  return [`登録に失敗しました（HTTP ${response.status}）`];
}

async function requestSalesRecords(facilityId: string): Promise<SalesRecordsResult> {
  try {
    const response = await fetch(`${APP_BASE_PATH}/api/sales-records?facilityId=${encodeURIComponent(facilityId)}`, {
      credentials: "same-origin",
    });
    if (!response.ok) return { ok: false, message: (await readErrorLines(response)).join(" ") };
    const body = (await response.json()) as { records: RegisteredRecord[] };
    return { ok: true, records: body.records };
  } catch {
    return { ok: false, message: "登録済みの売上を読み込めませんでした" };
  }
}

export function useSalesRecordList(facilityId: string): SalesRecordListState & { isLoading: boolean; loadedFacilityId: string | null; reload: () => Promise<void> } {
  const [records, setRecords] = useState<RegisteredRecord[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(facilityId !== "");
  const [loadedFacilityId, setLoadedFacilityId] = useState<string | null>(null);
  const [trackedFacilityId, setTrackedFacilityId] = useState(facilityId);
  if (trackedFacilityId !== facilityId) {
    setTrackedFacilityId(facilityId);
    if (!facilityId) {
      setRecords([]);
      setLoadError(null);
      setIsLoading(false);
    }
  }

  const reload = useCallback(async () => {
    if (!facilityId) {
      setRecords([]);
      setLoadError(null);
      setIsLoading(false);
      return;
    }
    const result = await requestSalesRecords(facilityId);
    if (result.ok) {
      setRecords(result.records);
      setLoadError(null);
    } else {
      setLoadError(result.message);
    }
    setIsLoading(false);
    setLoadedFacilityId(facilityId);
  }, [facilityId]);

  useEffect(() => {
    if (!facilityId) return;
    requestSalesRecords(facilityId).then((result) => {
      if (result.ok) {
        setRecords(result.records);
        setLoadError(null);
      } else {
        setLoadError(result.message);
      }
      setIsLoading(false);
      setLoadedFacilityId(facilityId);
    });
  }, [facilityId]);

  return {
    records,
    loadError,
    isLoading,
    loadedFacilityId,
    reload,
  };
}
