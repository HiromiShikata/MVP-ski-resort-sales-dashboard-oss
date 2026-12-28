import { describe, expect, it } from "vitest";
import {
  AI_QUESTION_MAX_QUESTION_LENGTH,
  buildAiQuestionMessages,
  parseAiQuestionRequest,
  utcDay,
} from "./ai-question";

describe("parseAiQuestionRequest", () => {
  it.each([
    { name: "non-object", body: null },
    { name: "missing fields", body: {} },
    { name: "blank question", body: { areas: ["daily-sales-weather"], question: "  ", screenTitle: "画面", screenContext: "データ" } },
    { name: "blank screen title", body: { areas: ["daily-sales-weather"], question: "質問", screenTitle: "\n", screenContext: "データ" } },
    { name: "question is not a string", body: { areas: ["daily-sales-weather"], question: 1, screenTitle: "画面", screenContext: "データ" } },
    { name: "screen title is not a string", body: { areas: ["daily-sales-weather"], question: "質問", screenTitle: 1, screenContext: "データ" } },
    { name: "screen context is not a string", body: { areas: ["daily-sales-weather"], question: "質問", screenTitle: "画面", screenContext: 1 } },
    {
      name: "question exceeds 500 characters",
      body: { areas: ["daily-sales-weather"], question: "あ".repeat(AI_QUESTION_MAX_QUESTION_LENGTH + 1), screenTitle: "画面", screenContext: "データ" },
    },
  ])("rejects $name with Japanese messages", ({ body }) => {
    const result = parseAiQuestionRequest(body);
    expect(result.kind).toBe("invalid");
    if (result.kind === "invalid") expect(result.messages.every((message) => /[ぁ-んァ-ン一-龯]/.test(message))).toBe(true);
  });

  it.each([
    { areas: ["daily-sales-weather"], question: "あ".repeat(500), screenTitle: "画面", screenContext: "データ" },
    { areas: ["daily-sales-weather"], question: "質問", screenTitle: "画面", screenContext: "あ".repeat(4_000) },
  ])("accepts a request at its length boundary", (body) => {
    expect(parseAiQuestionRequest(body)).toEqual({ kind: "ok", request: body });
  });

  it("accepts a blank screen context as an empty string", () => {
    expect(parseAiQuestionRequest({ areas: ["daily-sales-weather"], question: "質問", screenTitle: "画面", screenContext: "  " })).toEqual({
      kind: "ok",
      request: { areas: ["daily-sales-weather"], question: "質問", screenTitle: "画面", screenContext: "" },
    });
  });

  it("trims accepted strings", () => {
    expect(parseAiQuestionRequest({ areas: ["daily-sales-weather"], question: " 質問 ", screenTitle: " 画面 ", screenContext: " データ " })).toEqual({
      kind: "ok",
      request: { areas: ["daily-sales-weather"], question: "質問", screenTitle: "画面", screenContext: "データ" },
    });
  });
});

describe("buildAiQuestionMessages", () => {
  it("gives the model all required Japanese answer instructions and screen data", () => {
    const messages = buildAiQuestionMessages({ areas: ["daily-sales-weather"], question: "売上はいくらですか", screenTitle: "売上画面", screenContext: "売上: 123万円" });
    expect(messages).toHaveLength(2);
    expect(messages[0].role).toBe("system");
    expect(messages[0].content).toMatch(/画面|データ/);
    expect(messages[0].content).toMatch(/数値/);
    expect(messages[0].content).toMatch(/日本語/);
    expect(messages[0].content).toMatch(/3|三/);
    expect(messages[0].content).toMatch(/引用|出典|示/);
    expect(messages[0].content).toMatch(/表示|載|データにない|分から/);
    expect(messages[0].content).toContain("数値は画面の表記のまま引用し、割合、差、平均などを自分で計算した値は答えないでください。");
    expect(messages[1]).toEqual({
      role: "user",
      content: expect.stringContaining("売上画面"),
    });
    expect(messages[1].content).toContain("売上: 123万円");
    expect(messages[1].content).toContain("売上はいくらですか");
  });
});

describe("utcDay", () => {
  it.each([
    { nowMs: Date.parse("2026-12-19T23:59:59.999Z"), expected: "2026-12-19" },
    { nowMs: Date.parse("2026-12-20T00:00:00.000Z"), expected: "2026-12-20" },
    { nowMs: Date.parse("2026-12-20T23:59:59.999Z"), expected: "2026-12-20" },
    { nowMs: Date.parse("2026-12-21T00:00:00.000Z"), expected: "2026-12-21" },
  ])("returns $expected at UTC boundaries", ({ nowMs, expected }) => {
    expect(utcDay(nowMs)).toBe(expected);
  });
});
