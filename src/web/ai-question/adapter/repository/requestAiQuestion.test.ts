import { describe, expect, it } from "vitest";
import { aiQuestionGenericFailureMessage, requestAiQuestion, type AiQuestionRequest } from "./requestAiQuestion";

const request: AiQuestionRequest = { areas: ["facility-comparison"], question: "来場者数は？", screenTitle: "施設の比較", screenContext: "来場者数 合計 16,066 人" };

function fakeFetch(outcome: { status: number; body: string } | "network-error") {
  return (async () => {
    if (outcome === "network-error") throw new TypeError("Failed to fetch");
    return new Response(outcome.body, { status: outcome.status, headers: { "Content-Type": "application/json" } });
  }) as typeof fetch;
}

describe("requestAiQuestion", () => {
  it("sends the requested areas in the JSON body", async () => {
    let requestBody: unknown;
    await requestAiQuestion(request, async (_url, options) => {
      requestBody = JSON.parse(String(options?.body));
      return new Response(JSON.stringify({ answer: "回答" }), { status: 200 });
    });
    expect(requestBody).toEqual(request);
  });
  it.each([
    {
      name: "returns the answer on HTTP 200",
      outcome: { status: 200, body: JSON.stringify({ answer: "来場者数は16,066人です。" }) } as const,
      expected: { kind: "answered", answer: "来場者数は16,066人です。" },
    },
    {
      name: "returns the first server message on HTTP 429",
      outcome: { status: 429, body: JSON.stringify({ error: "daily_limit_reached", messages: ["本日の質問回数の上限に達しました。明日またお試しください"] }) } as const,
      expected: { kind: "failed", message: "本日の質問回数の上限に達しました。明日またお試しください" },
    },
    {
      name: "returns the first server message on HTTP 401",
      outcome: { status: 401, body: JSON.stringify({ error: "unauthenticated", messages: ["ログインしてください"] }) } as const,
      expected: { kind: "failed", message: "ログインしてください" },
    },
    {
      name: "returns the generic failure when the error body has no messages",
      outcome: { status: 500, body: "not json" } as const,
      expected: { kind: "failed", message: aiQuestionGenericFailureMessage },
    },
    {
      name: "returns the generic failure when the request never reaches the server",
      outcome: "network-error" as const,
      expected: { kind: "failed", message: aiQuestionGenericFailureMessage },
    },
  ])("$name", async ({ outcome, expected }) => {
    expect(await requestAiQuestion(request, fakeFetch(outcome))).toEqual(expected);
  });
});
