export type AiQuestionPanelState =
  | { kind: "idle" }
  | { kind: "loading"; question: string }
  | { kind: "answered"; question: string; answer: string }
  | { kind: "failed"; question: string; message: string };
