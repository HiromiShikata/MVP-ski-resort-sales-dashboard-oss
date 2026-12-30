import { useCallback, useEffect, useState } from "react";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import type { RegisteredRecord } from "../../domain/sales-registration";

const emptyRecords: RegisteredRecord[] = [];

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

  const reload = useCallback(async () => {
    if (!facilityId) {
      setRecords([]);
      setLoadError(null);
      setIsLoading(false);
      return;
    }
    try {
      const response = await fetch(`${APP_BASE_PATH}/api/sales-records?facilityId=${encodeURIComponent(facilityId)}`, {
        credentials: "same-origin",
      });
      if (!response.ok) {
        setLoadError((await readErrorLines(response)).join(" "));
        setIsLoading(false);
        setLoadedFacilityId(facilityId);
        return;
      }
      const body = (await response.json()) as { records: RegisteredRecord[] };
      setRecords(body.records);
      setLoadError(null);
      setIsLoading(false);
      setLoadedFacilityId(facilityId);
    } catch {
      setIsLoading(false);
      setLoadError("登録済みの売上を読み込めませんでした");
      setLoadedFacilityId(facilityId);
    }
  }, [facilityId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const selectedFacilityLoaded = facilityId === "" || loadedFacilityId === facilityId;
  return {
    records: selectedFacilityLoaded ? records : emptyRecords,
    loadError: selectedFacilityLoaded ? loadError : null,
    isLoading: isLoading || (facilityId !== "" && loadedFacilityId !== facilityId),
    reload,
  };
}
