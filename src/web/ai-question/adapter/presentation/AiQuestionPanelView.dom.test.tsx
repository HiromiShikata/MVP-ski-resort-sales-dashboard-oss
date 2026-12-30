import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AiQuestionPanelState } from "../../domain/ai-question-panel-state";
import { AiQuestionPanelView } from "./AiQuestionPanelView";
import { readScreenContext } from "./readScreenContext";

afterEach(() => {
  cleanup();
});

function renderPanel(props: { open: boolean; state: AiQuestionPanelState }) {
  const handlers = {
    onOpen: vi.fn(),
    onClose: vi.fn(),
    onSubmit: vi.fn(),
  };
  render(<AiQuestionPanelView {...handlers} {...props} />);
  return handlers;
}

describe("AiQuestionPanelView closed state", () => {
  it("offers only a button that reopens the panel and calls onOpen", () => {
    const handlers = renderPanel({ open: false, state: { kind: "idle" } });

    expect(screen.queryByRole("complementary", { name: "AI に質問" })).toBeNull();
    expect(screen.queryByRole("textbox", { name: "質問を入力" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "AI に質問" }));
    expect(handlers.onOpen).toHaveBeenCalledTimes(1);
  });
});

describe("AiQuestionPanelView open state", () => {
  it("shows the panel with the example questions, the input and the send button", () => {
    renderPanel({ open: true, state: { kind: "idle" } });

    const panel = screen.getByRole("complementary", { name: "AI に質問" });
    expect(within(panel).getByRole("button", { name: "施設別の売上を比較" })).toBeTruthy();
    expect(within(panel).getByRole("button", { name: "来場者数は？" })).toBeTruthy();
    expect(within(panel).getByRole("button", { name: "前年比は？" })).toBeTruthy();
    expect(within(panel).getByRole("textbox", { name: "質問を入力" })).toBeTruthy();
    expect(within(panel).getByRole("button", { name: "送信" })).toBeTruthy();
    expect(within(panel).queryByRole("alert")).toBeNull();
  });

  it("submits the tapped example question with the given areas", () => {
    const handlers = renderPanel({ open: true, state: { kind: "idle" } });

    fireEvent.click(screen.getByRole("button", { name: "来場者数は？" }));
    expect(handlers.onSubmit).toHaveBeenCalledWith("来場者数は？", []);
  });

  it("submits the typed question trimmed, and ignores a blank question", () => {
    const handlers = renderPanel({ open: true, state: { kind: "idle" } });
    const input = screen.getByRole("textbox", { name: "質問を入力" });

    fireEvent.change(input, { target: { value: "  前年比は？  " } });
    fireEvent.submit(input.closest("form") as HTMLFormElement);
    expect(handlers.onSubmit).toHaveBeenCalledWith("前年比は？", []);

    handlers.onSubmit.mockClear();
    fireEvent.change(input, { target: { value: "   " } });
    fireEvent.submit(input.closest("form") as HTMLFormElement);
    expect(handlers.onSubmit).not.toHaveBeenCalled();
  });

  it("calls onClose from the close button", () => {
    const handlers = renderPanel({ open: true, state: { kind: "idle" } });

    fireEvent.click(screen.getByRole("button", { name: "閉じる" }));
    expect(handlers.onClose).toHaveBeenCalledTimes(1);
  });

  it("keeps the values used by an example in the context sent with the question", () => {
    const screenContent = document.createElement("section");
    screenContent.innerHTML = `<h1>施設の比較</h1><p>売上 120万円</p><p>来場者数 300人</p>`;
    Object.defineProperty(screenContent, "innerText", { configurable: true, value: screenContent.textContent ?? "" });
    document.body.append(screenContent);
    const context = readScreenContext(screenContent);
    const handlers = renderPanel({ open: true, state: { kind: "idle" } });

    fireEvent.click(screen.getByRole("button", { name: "来場者数は？" }));

    expect(context).toContain("120万円");
    expect(context).toContain("300人");
    expect(handlers.onSubmit).toHaveBeenCalledWith("来場者数は？", []);
  });
});

describe("AiQuestionPanelView answer states", () => {
  it.each([
    {
      name: "loading announces the status and disables sending",
      state: { kind: "loading", question: "前年比は？" } as const,
      status: "回答を作成中です…",
      alert: null,
      disabled: true,
    },
    {
      name: "answered shows the question and the answer",
      state: { kind: "answered", question: "前年比は？", answer: "前年より高い値です。" } as const,
      status: null,
      alert: null,
      disabled: false,
    },
    {
      name: "failed shows the message in an alert",
      state: { kind: "failed", question: "来場者数は？", message: "ログインしてください" } as const,
      status: null,
      alert: "ログインしてください",
      disabled: false,
    },
  ])("$name", ({ state, status, alert, disabled }) => {
    renderPanel({ open: true, state });

    const panel = screen.getByRole("complementary", { name: "AI に質問" });
    if (status !== null) expect(within(panel).getByRole("status").textContent).toBe(status);
    else expect(within(panel).queryByRole("status")).toBeNull();

    if (alert !== null) expect(within(panel).getByRole("alert").textContent).toContain(alert);
    else expect(within(panel).queryByRole("alert")).toBeNull();

    const send = within(panel).getByRole("button", { name: "送信" }) as HTMLButtonElement;
    expect(send.disabled).toBe(disabled);
    const example = within(panel).getByRole("button", { name: "前年比は？" }) as HTMLButtonElement;
    expect(example.disabled).toBe(disabled);
  });

  it("answered shows the question text and the answer text", () => {
    renderPanel({
      open: true,
      state: { kind: "answered", question: "前年比は？", answer: "前年より高い値です。" },
    });

    const panel = screen.getByRole("complementary", { name: "AI に質問" });
    expect(within(panel).getByText("質問: 前年比は？")).toBeTruthy();
    expect(within(panel).getByText("前年より高い値です。")).toBeTruthy();
  });
});
