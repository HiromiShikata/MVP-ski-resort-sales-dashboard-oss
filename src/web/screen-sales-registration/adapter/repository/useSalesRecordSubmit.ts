import { useCallback, useState } from "react";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import type { SalesRegistrationMessage } from "../../domain/sales-registration";

async function readErrorLines(response: Response): Promise<string[]> {
  const body: unknown = await response.json().catch(() => null);
  if (typeof body === "object" && body !== null) {
    const messages = (body as Record<string, unknown>).messages;
    if (Array.isArray(messages) && messages.every((item) => typeof item === "string")) return messages;
  }
  return [`登録に失敗しました（HTTP ${response.status}）`];
}

export function useSalesRecordSubmit(): {
  message: SalesRegistrationMessage;
  submitting: boolean;
  submit: (body: string, contentType: string) => Promise<boolean>;
  clearMessage: () => void;
} {
  const [message, setMessage] = useState<SalesRegistrationMessage>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = useCallback(async (body: string, contentType: string) => {
    setSubmitting(true);
    setMessage(null);
    try {
      const response = await fetch(`${APP_BASE_PATH}/api/sales-records`, {
        method: "POST",
        headers: { "Content-Type": contentType },
        body,
        credentials: "same-origin",
      });
      if (!response.ok) {
        setMessage({ kind: "error", lines: await readErrorLines(response) });
        return false;
      }
      const result = (await response.json()) as { registeredCount: number };
      setMessage({ kind: "success", lines: [`${result.registeredCount}件の売上を登録しました`] });
      return true;
    } catch {
      setMessage({ kind: "error", lines: ["通信に失敗しました。時間をおいて再度お試しください"] });
      return false;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const clearMessage = useCallback(() => setMessage(null), []);

  return { message, submitting, submit, clearMessage };
}
