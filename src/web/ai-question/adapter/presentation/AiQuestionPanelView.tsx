import { X } from "lucide-react";
import { LegacySparklesIcon } from "../../../lib/legacy-sparkles-icon";
import type { Area } from "../../../../domain/auth/permission";
import type { AiQuestionPanelState } from "../../domain/ai-question-panel-state";

/**
 * The panel is a block in the page flow, never an overlay: on a PC width it is the right column
 * beside the page body (the body narrows and never sits under it), and on a phone width it is a
 * block above the page body. `order-first` puts it before the body on a phone width and
 * `md:order-last` puts it after the body, on the right, on a PC width.
 */
export const AI_QUESTION_PANEL_HEIGHT_CLASS = "h-[50vh] md:h-[calc(100vh-8rem)]";
export const AI_QUESTION_PANEL_PLACEMENT_CLASS = "order-first md:order-last";

export function AiQuestionPanelView({
  open,
  state,
  onOpen,
  onClose,
  onSubmit,
  areas = [],
  examples,
}: {
  open: boolean;
  state: AiQuestionPanelState;
  onOpen: () => void;
  onClose: () => void;
  onSubmit: (question: string, areas: readonly Area[]) => void;
  areas?: readonly Area[];
  examples?: readonly string[];
}) {
  const visibleExamples = examples ?? [];
  if (!open) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className={`${AI_QUESTION_PANEL_PLACEMENT_CLASS} inline-flex h-10 items-center gap-2 self-start rounded-md bg-[#2F5E9E] px-4 text-sm font-semibold text-white hover:bg-[#264b7f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F5E9E]`}
      >
        <LegacySparklesIcon aria-hidden="true" className="h-4 w-4" />
        AI に質問
      </button>
    );
  }
  return (
    <aside
      className={`${AI_QUESTION_PANEL_PLACEMENT_CLASS} flex w-full min-w-0 flex-col rounded-lg border border-[#BDBFC3] bg-white text-[#1B2A41] shadow-xs md:sticky md:top-4 md:w-80 md:shrink-0 md:self-start ${AI_QUESTION_PANEL_HEIGHT_CLASS}`}
      aria-label="AI に質問"
    >
      <div className="flex items-center justify-between border-b border-[#E3E5E8] px-5 py-4">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <LegacySparklesIcon aria-hidden="true" className="h-4 w-4 text-[#2F5E9E]" />
          AI に質問
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="閉じる"
          className="rounded-md p-1 text-[#565960] hover:bg-[#F6F7F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F5E9E]"
        >
          <X aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>
      <ul className="flex flex-wrap gap-2 px-5 pt-4">
        {visibleExamples.map((example) => (
          <li key={example}>
            <button
              type="button"
              onClick={() => onSubmit(example, areas)}
              disabled={state.kind === "loading"}
              className="rounded-full border border-[#2F5E9E] px-3 py-1 text-xs text-[#2F5E9E] hover:bg-[#EEF3FA] disabled:opacity-50"
            >
              {example}
            </button>
          </li>
        ))}
      </ul>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 text-sm leading-relaxed">
        {state.kind === "loading" ? <p role="status">回答を作成中です…</p> : null}
        {state.kind === "answered" ? (
          <div className="flex flex-col gap-2">
            <p className="text-xs text-[#565960]">質問: {state.question}</p>
            <p className="whitespace-pre-wrap">{state.answer}</p>
          </div>
        ) : null}
        {state.kind === "failed" ? (
          <div role="alert" className="flex flex-col gap-2 text-red-700">
            <p className="text-xs text-[#565960]">質問: {state.question}</p>
            <p>{state.message}</p>
          </div>
        ) : null}
      </div>
      <form
        className="flex gap-2 border-t border-[#E3E5E8] px-5 py-4"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const question = String(new FormData(form).get("question") ?? "").trim();
          if (question === "") return;
          form.reset();
          onSubmit(question, areas);
        }}
      >
        <input
          name="question"
          type="text"
          placeholder="質問を入力"
          aria-label="質問を入力"
          maxLength={500}
          className="h-10 min-w-0 flex-1 rounded-md border border-[#BDBFC3] px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F5E9E]"
        />
        <button
          type="submit"
          disabled={state.kind === "loading"}
          className="h-10 shrink-0 rounded-md bg-[#2F5E9E] px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          送信
        </button>
      </form>
    </aside>
  );
}
