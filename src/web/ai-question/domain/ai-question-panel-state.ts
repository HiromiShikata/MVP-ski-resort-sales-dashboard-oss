export const aiQuestionExamples = ["施設別の売上を比較", "来場者数は？", "前年比は？"] as const;

export type AiQuestionPanelState =
  | { kind: "idle" }
  | { kind: "loading"; question: string }
  | { kind: "answered"; question: string; answer: string }
  | { kind: "failed"; question: string; message: string };
