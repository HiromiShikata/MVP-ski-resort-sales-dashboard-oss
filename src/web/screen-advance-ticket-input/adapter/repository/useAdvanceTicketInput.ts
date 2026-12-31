import { useCallback, useEffect, useState } from "react";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import type {
  AdvanceTicketRecord,
  AdvanceTicketType,
} from "../../../../domain/advance-ticket/advance-ticket";

export function useAdvanceTicketInput(facilityId: string) {
  const [purchaseDate, setPurchaseDate] = useState("");
  const [usageDate, setUsageDate] = useState("");
  const [ticketType, setTicketType] = useState<AdvanceTicketType>("full_day");
  const [ticketCount, setTicketCount] = useState("");
  const [amountYen, setAmountYen] = useState("");
  const [records, setRecords] = useState<AdvanceTicketRecord[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRecords = useCallback(async () => {
    if (!facilityId) {
      setRecords([]);
      return;
    }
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
    setRecords(body.records as AdvanceTicketRecord[]);
  }, [facilityId]);

  useEffect(() => {
    setError(null);
    void loadRecords().catch((cause: unknown) => {
      setError(
        cause instanceof Error
          ? cause.message
          : "前売り券を読み込めませんでした",
      );
    });
  }, [loadRecords]);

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
      await loadRecords();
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
