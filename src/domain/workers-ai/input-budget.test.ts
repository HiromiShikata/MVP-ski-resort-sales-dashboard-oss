import { describe, expect, it } from "vitest";
import { isWithinWorkersAiInputBudget, utf8ByteLength, WORKERS_AI_DAILY_CALL_LIMIT, WORKERS_AI_MAX_INPUT_BYTES, WORKERS_AI_MAX_OUTPUT_TOKENS } from "./input-budget";

it("defines the product-wide Workers AI budgets", () => {
  expect(WORKERS_AI_DAILY_CALL_LIMIT).toBe(20);
  expect(WORKERS_AI_MAX_INPUT_BYTES).toBe(12_000);
  expect(WORKERS_AI_MAX_OUTPUT_TOKENS).toBe(400);
});

describe("isWithinWorkersAiInputBudget", () => {
  it.each([
    { name: "empty prompt", messages: [], expected: true },
    { name: "exactly the byte budget", messages: [{ role: "user" as const, content: "a".repeat(WORKERS_AI_MAX_INPUT_BYTES) }], expected: true },
    { name: "one byte over the budget", messages: [{ role: "user" as const, content: "a".repeat(WORKERS_AI_MAX_INPUT_BYTES + 1) }], expected: false },
    { name: "multi-byte text counts UTF-8 bytes, not characters", messages: [{ role: "user" as const, content: "あ".repeat(4_000) }], expected: true },
    { name: "three bytes per character crosses the budget sooner", messages: [{ role: "user" as const, content: "あ".repeat(4_001) }], expected: false },
    { name: "budget is shared by all messages", messages: [{ role: "system" as const, content: "a".repeat(6_000) }, { role: "user" as const, content: "b".repeat(6_001) }], expected: false },
  ])("$name", ({ messages, expected }) => {
    expect(isWithinWorkersAiInputBudget(messages)).toBe(expected);
  });

  it("measures UTF-8 bytes", () => {
    expect(utf8ByteLength("あA")).toBe(4);
  });
});
