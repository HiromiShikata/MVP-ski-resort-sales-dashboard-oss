import { useCallback, useRef, useState } from "react";
import type { AiQuestionPanelState } from "../../domain/ai-question-panel-state";
import { requestAiQuestion, type AiQuestionRequest, type AiQuestionResult } from "./requestAiQuestion";

export function useAiQuestionPanel(ask: (request: AiQuestionRequest) => Promise<AiQuestionResult> = requestAiQuestion) {
  const [state, setState] = useState<AiQuestionPanelState>({ kind: "idle" });
  const requestIdRef = useRef(0);
  const submit = useCallback(
    async (request: AiQuestionRequest) => {
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      setState({ kind: "loading", question: request.question });
      const result = await ask(request);
      if (requestId !== requestIdRef.current) return;
      setState(
        result.kind === "answered"
          ? { kind: "answered", question: request.question, answer: result.answer }
          : { kind: "failed", question: request.question, message: result.message },
      );
    },
    [ask],
  );
  const reset = useCallback(() => {
    requestIdRef.current += 1;
    setState({ kind: "idle" });
  }, []);
  return { state, submit, reset };
}
