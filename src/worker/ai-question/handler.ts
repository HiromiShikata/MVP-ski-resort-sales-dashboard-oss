import { D1AiQuestionUsageStore } from "../../adapter/d1/D1AiQuestionUsageStore";
import { AI_DAILY_LIMIT_MESSAGE } from "./daily-limit-message";
import {
  AI_QUESTION_MODEL,
  buildAiQuestionMessages,
  parseAiQuestionRequest,
  utcDay,
  type AiChatMessage,
} from "../../domain/ai-question/ai-question";
import { isPermitted, type Area } from "../../domain/auth/permission";
import { isWithinWorkersAiInputBudget, WORKERS_AI_DAILY_CALL_LIMIT, WORKERS_AI_MAX_OUTPUT_TOKENS } from "../../domain/workers-ai/input-budget";
import { jsonResponse } from "../http/json-response";
import type { Env } from "../index";
import { findAuthenticatedUser } from "../session/find-authenticated-user";

export async function handlePostAiQuestion(request: Request, env: Env, nowMs: number): Promise<Response> {
  const user = await findAuthenticatedUser(request, env.DB, nowMs, env.SUPER_ADMIN_LOGIN_ID ?? "");
  if (user === null) return jsonResponse({ error: "unauthenticated", messages: ["ログインしてください"] }, 401);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return invalid(["JSONの形式が正しくありません"]);
  }
  const parsed = parseAiQuestionRequest(body);
  if (parsed.kind === "invalid") return invalid(parsed.messages);
  if (!parsed.request.areas.every((area) => isPermitted(user.role, area as Area, "read"))) {
    return jsonResponse({ error: "forbidden", messages: ["この操作を行う権限がありません"] }, 403);
  }
  const messages = buildAiQuestionMessages(parsed.request);
  if (!isWithinWorkersAiInputBudget(messages)) return invalid(["画面データが大きすぎます。表示する範囲を狭めてから質問してください"]);
  const usageStore = new D1AiQuestionUsageStore(env.DB);
  if (!(await usageStore.tryConsumeDailyCall(utcDay(nowMs), WORKERS_AI_DAILY_CALL_LIMIT))) {
    return jsonResponse({ error: "daily_limit_reached", messages: [AI_DAILY_LIMIT_MESSAGE] }, 429);
  }
  try {
    if (env.AI === undefined) return unavailable();
    const result = await runAiQuestion(env.AI, {
      messages,
      max_tokens: WORKERS_AI_MAX_OUTPUT_TOKENS,
    });
    if (typeof result !== "object" || result === null || !("response" in result) || typeof result.response !== "string") {
      console.error("AI question returned an unusable response", describeAiQuestionResult(result));
      return unavailable();
    }
    const answer = result.response.trim();
    if (answer === "") {
      console.error("AI question returned an empty response");
      return emptyUnavailable();
    }
    return jsonResponse({ answer }, 200);
  } catch (error) {
    console.error("AI question failed", error);
    return unavailable();
  }
}

type AiQuestionInput = { messages: AiChatMessage[]; max_tokens: number };
type AiQuestionOutput = { response?: string } | ReadableStream;

function runAiQuestion(ai: { run(model: string, input: unknown): Promise<unknown> }, input: AiQuestionInput): Promise<AiQuestionOutput> {
  return ai.run(AI_QUESTION_MODEL, input) as Promise<AiQuestionOutput>;
}

function describeAiQuestionResult(result: unknown): { type: string; keys?: string[] } {
  if (typeof result !== "object" || result === null) return { type: typeof result };
  return { type: Array.isArray(result) ? "array" : "object", keys: Object.keys(result) };
}

function invalid(messages: string[]): Response {
  return jsonResponse({ error: "invalid_request", messages }, 400);
}

function unavailable(): Response {
  return jsonResponse({ error: "ai_unavailable", messages: ["AI から回答を取得できませんでした"] }, 502);
}

function emptyUnavailable(): Response {
  return jsonResponse({ error: "ai_unavailable", messages: ["答えを作れませんでした。画面にある項目について、言い方を変えて質問してください。"] }, 502);
}
