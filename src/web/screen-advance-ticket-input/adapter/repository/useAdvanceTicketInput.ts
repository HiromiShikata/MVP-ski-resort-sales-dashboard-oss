import { useEffect, useState } from "react";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import type {
  AdvanceTicketRecord,
  AdvanceTicketType,
} from "../../../../domain/advance-ticket/advance-ticket";

async function requestAdvanceTicketRecords(facilityId: string): Promise<AdvanceTicketRecord[]> {
  const response = await fetch(
    `${APP_BASE_PATH}/api/advance-tickets?facilityId=${encodeURIComponent(facilityId)}`,
    { credentials: "same-origin" },
  );
  const body = (await response.json().catch(() => null)) as {
    records?: unknown;
    messages?: string[];
  } | null;
  if (!response.ok || !Array.isArray(body?.records)) {
    throw new Error(
      body?.messages?.join("、") ?? "前売り券を読み込めませんでした",
    );
  }
  return body.records as AdvanceTicketRecord[];
}

export function useAdvanceTicketInput(facilityId: string) {
  const [purchaseDate, setPurchaseDate] = useState("");
  const [usageDate, setUsageDate] = useState("");
  const [ticketType, setTicketType] = useState<AdvanceTicketType>("full_day");
  const [ticketCount, setTicketCount] = useState("");
  const [amountYen, setAmountYen] = useState("");
  const [records, setRecords] = useState<AdvanceTicketRecord[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trackedFacilityId, setTrackedFacilityId] = useState(facilityId);
  if (trackedFacilityId !== facilityId) {
    setTrackedFacilityId(facilityId);
    setError(null);
    if (!facilityId) setRecords([]);
  }

  useEffect(() => {
    if (!facilityId) return;
    requestAdvanceTicketRecords(facilityId)
      .then((next) => setRecords(next))
      .catch((cause: unknown) => {
        setError(
          cause instanceof Error
            ? cause.message
            : "前売り券を読み込めませんでした",
        );
      });
  }, [facilityId]);

  const reset = () => {
    setPurchaseDate("");
    setUsageDate("");
    setTicketType("full_day");
    setTicketCount("");
    setAmountYen("");
  };

  const submit = async () => {
    if (!facilityId) {
      setError("施設を選択してください");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`${APP_BASE_PATH}/api/advance-tickets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          facilityId,
          purchaseDate,
          usageDate,
          ticketType,
          ticketCount: Number(ticketCount),
          amountYen: Number(amountYen),
        }),
      });
      const body = (await response.json().catch(() => null)) as {
        record?: AdvanceTicketRecord;
        messages?: string[];
      } | null;
      if (!response.ok || body?.record === undefined) {
        setError(
          body?.messages?.join("、") ?? "前売り券を登録できませんでした",
        );
        return;
      }
      reset();
      setRecords(await requestAdvanceTicketRecords(facilityId));
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : "通信に失敗しました。時間をおいて再度お試しください",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return {
    purchaseDate,
    usageDate,
    ticketType,
    ticketCount,
    amountYen,
    records,
    submitting,
    error,
    setPurchaseDate,
    setUsageDate,
    setTicketType,
    setTicketCount,
    setAmountYen,
    reset,
    submit,
  };
}
