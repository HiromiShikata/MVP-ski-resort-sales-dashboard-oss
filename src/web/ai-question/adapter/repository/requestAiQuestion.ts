import { APP_BASE_PATH } from "../../../../shared/app-path";
import type { Area } from "../../../../domain/auth/permission";

export type AiQuestionRequest = { areas: Area[]; question: string; screenTitle: string; screenContext: string };

export type AiQuestionResult = { kind: "answered"; answer: string } | { kind: "failed"; message: string };

export const aiQuestionGenericFailureMessage = "回答できませんでした。時間をおいて再度お試しください。";

type AiQuestionResponseBody = { answer?: unknown; messages?: unknown };

function readFirstMessage(body: AiQuestionResponseBody | null): string | null {
  if (!Array.isArray(body?.messages)) return null;
  const first: unknown = body.messages[0];
  return typeof first === "string" ? first : null;
}

export async function requestAiQuestion(
  request: AiQuestionRequest,
  fetchFn: typeof fetch = fetch,
): Promise<AiQuestionResult> {
  let response: Response;
  try {
    response = await fetchFn(`${APP_BASE_PATH}/api/ai-question`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      credentials: "same-origin",
    });
  } catch {
    return { kind: "failed", message: aiQuestionGenericFailureMessage };
  }
  const body = (await response.json().catch(() => null)) as AiQuestionResponseBody | null;
  if (response.ok && typeof body?.answer === "string") return { kind: "answered", answer: body.answer };
  return { kind: "failed", message: readFirstMessage(body) ?? aiQuestionGenericFailureMessage };
}
