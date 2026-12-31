export const WORKERS_AI_DAILY_CALL_LIMIT = 20;
export const WORKERS_AI_MAX_OUTPUT_TOKENS = 400;
export const WORKERS_AI_MAX_INPUT_BYTES = 12_000;

export type WorkersAiChatMessage = { role: "system" | "user"; content: string };

export function utf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

export function isWithinWorkersAiInputBudget(messages: readonly WorkersAiChatMessage[]): boolean {
  return messages.reduce((total, message) => total + utf8ByteLength(message.content), 0) <= WORKERS_AI_MAX_INPUT_BYTES;
}
