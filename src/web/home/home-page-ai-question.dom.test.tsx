import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HomePage } from "./index";

vi.mock("recharts", async (importOriginal) => ({ ...(await importOriginal<typeof import("recharts")>()), ResponsiveContainer: () => null }));

const user = { id: "user-1", loginId: "login-1", displayName: "利用者", role: { id: "role-owner", name: "Owner", kind: "owner" as const, facilityScope: "all" as const, permissions: [] } };

const stubFacilities = [
  { id: "facility-a", name: "施設A", facilityType: "ski_resort", jmaAreaCode: "", createdAtIso: "2026-12-01T00:00:00.000Z" },
  { id: "facility-b", name: "施設B", facilityType: "ski_resort", jmaAreaCode: "", createdAtIso: "2026-12-01T00:00:00.000Z" },
];

function routeFetch(aiFetch: (url: string, options?: RequestInit) => Promise<Response>) {
  return vi.fn((url: string, options?: RequestInit) =>
    url.includes("/api/ai-question")
      ? aiFetch(url, options)
      : url.includes("/api/facilities")
        ? Promise.resolve(new Response(JSON.stringify({ facilities: stubFacilities }), { status: 200 }))
        : Promise.resolve(new Response(JSON.stringify({ messages: ["not stubbed"] }), { status: 503 })),
  );
}

function renderHomePage() {
  return render(<HomePage user={user} onLoggedOut={() => undefined} />);
}

function answerFetch(answer: string) {
  vi.stubGlobal(
    "fetch",
    routeFetch(() => Promise.resolve(new Response(JSON.stringify({ answer }), { status: 200 }))),
  );
}

beforeEach(() => {
  window.history.replaceState({}, "", "/");
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function stubResizeObserver() {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Object.defineProperty(HTMLElement.prototype, "innerText", {
    configurable: true,
    get() {
      return this.textContent ?? "";
    },
  });
}

async function flushAnswerUpdate() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe("HomePage AI question panel", () => {
  it.each([true, false])(
    "never reserves bottom padding in the page body for the panel, with the panel open=%s",
    (open) => {
      stubResizeObserver();
      renderHomePage();
      if (!open) fireEvent.click(screen.getByRole("button", { name: "閉じる" }));

      const content = document.querySelector("main > section");
      expect(content).not.toBeNull();
      expect(content?.className).not.toContain("pb-[40vh]");
      expect(content?.className).not.toContain("sm:pb-[40vh]");
    },
  );

  it("renders the open panel in the page flow beside the body, not as an overlay", () => {
    stubResizeObserver();
    renderHomePage();

    const panel = screen.getByRole("complementary", { name: "AI に質問" });
    expect(panel.className).not.toContain("fixed");
    expect(panel.className).not.toContain("bottom-0");
    expect(panel.className).toContain("order-first");
    expect(panel.className).toContain("md:order-last");
    expect(panel.className).toContain("md:w-80");
    expect(panel.className).toContain("md:sticky");
  });

  it("opens on load, closes into the button above the page body, and reopens from that button", () => {
    stubResizeObserver();
    renderHomePage();

    expect(screen.getByRole("complementary", { name: "AI に質問" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "閉じる" }));
    expect(screen.queryByRole("complementary", { name: "AI に質問" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "AI に質問" }));
    expect(screen.getByRole("complementary", { name: "AI に質問" })).toBeTruthy();
  });

  it("sends the question, current screen title, and current screen content, then shows a failed response message", async () => {
    stubResizeObserver();
    let requestOptions: RequestInit | undefined;
    const fetchMock = vi.fn((_url: string, options?: RequestInit) => {
      requestOptions = options;
      return Promise.resolve(
        new Response(JSON.stringify({ error: "daily_limit_reached", messages: ["本日の質問回数の上限です"] }), {
          status: 429,
        }),
      );
    });
    vi.stubGlobal("fetch", routeFetch(fetchMock));
    renderHomePage();
    fireEvent.click(screen.getByRole("button", { name: "売上の登録" }));
    fireEvent.change(screen.getByRole("textbox", { name: "質問を入力" }), { target: { value: "売上はいくらですか" } });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));

    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("本日の質問回数の上限です"));
    const payload = JSON.parse(String(requestOptions?.body)) as { areas: string[]; question: string; screenTitle: string; screenContext: string };
    expect(payload).toMatchObject({
      question: "売上はいくらですか",
      screenTitle: "売上の登録",
    });
    expect(payload.areas).toEqual(["sales-registration"]);
    expect(payload.screenContext).toContain("売上を入力して登録");
  });

  it.each([
    { label: "設定", path: "/settings", screenTitle: "設定" },
    { label: "アカウント発行", path: "/settings/accounts", screenTitle: "アカウント発行" },
  ])("does not send screen text for $label", async ({ path, screenTitle }) => {
    stubResizeObserver();
    let requestOptions: RequestInit | undefined;
    vi.stubGlobal("fetch", routeFetch((_url, options) => {
      requestOptions = options;
      return Promise.resolve(new Response(JSON.stringify({ answer: "回答" }), { status: 200 }));
    }));
    window.history.replaceState({}, "", path);
    renderHomePage();
    fireEvent.change(screen.getByRole("textbox", { name: "質問を入力" }), { target: { value: "質問" } });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));
    await waitFor(() => expect(requestOptions).toBeDefined());
    expect(JSON.parse(String(requestOptions?.body))).toMatchObject({ screenTitle, screenContext: "" });
  });

  it("sends the facility comparison screen text", async () => {
    stubResizeObserver();
    let requestOptions: RequestInit | undefined;
    vi.stubGlobal("fetch", routeFetch((_url, options) => {
      requestOptions = options;
      return Promise.resolve(new Response(JSON.stringify({ answer: "回答" }), { status: 200 }));
    }));
    renderHomePage();
    fireEvent.change(screen.getByRole("textbox", { name: "質問を入力" }), { target: { value: "質問" } });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));
    await waitFor(() => expect(requestOptions).toBeDefined());
    expect(JSON.parse(String(requestOptions?.body)).screenContext).toContain("施設");
  });

  it.each([
    { control: "screen", change: () => fireEvent.click(screen.getByRole("button", { name: "日別・週別の売上と天気" })) },
    { control: "facility", change: () => fireEvent.change(screen.getByRole("combobox", { name: "施設" }), { target: { value: "facility-b" } }) },
    { control: "period", change: () => fireEvent.change(screen.getByRole("combobox", { name: "期間" }), { target: { value: "30" } }) },
  ])("clears an answer when the $control changes", async ({ change }) => {
    stubResizeObserver();
    answerFetch("回答です");
    renderHomePage();
    fireEvent.change(screen.getByRole("textbox", { name: "質問を入力" }), { target: { value: "質問" } });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));
    await waitFor(() => expect(screen.getByText("回答です")).toBeTruthy());

    change();
    expect(screen.queryByText("回答です")).toBeNull();
  });

  it.each([
    { control: "screen", change: () => fireEvent.click(screen.getByRole("button", { name: "日別・週別の売上と天気" })) },
    { control: "facility", change: () => fireEvent.change(screen.getByRole("combobox", { name: "施設" }), { target: { value: "facility-b" } }) },
    { control: "period", change: () => fireEvent.change(screen.getByRole("combobox", { name: "期間" }), { target: { value: "30" } }) },
  ])("does not show a late answer after the $control changes", async ({ change }) => {
    stubResizeObserver();
    let resolveAnswer: ((response: Response) => void) | undefined;
    vi.stubGlobal("fetch", routeFetch(() => new Promise<Response>((resolve) => { resolveAnswer = resolve; })));
    renderHomePage();
    fireEvent.change(screen.getByRole("textbox", { name: "質問を入力" }), { target: { value: "質問" } });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));
    await waitFor(() => expect(screen.getByRole("status")).toBeTruthy());
    await waitFor(() => expect(screen.getByRole("option", { name: "施設B" })).toBeTruthy());
    change();
    resolveAnswer?.(new Response(JSON.stringify({ answer: "古い画面の回答" }), { status: 200 }));
    await flushAnswerUpdate();
    expect(screen.queryByText("古い画面の回答")).toBeNull();
    expect(screen.queryByText("質問: 質問")).toBeNull();
  });

  it("shows the late answer after the same flush when no control changes", async () => {
    stubResizeObserver();
    let resolveAnswer: ((response: Response) => void) | undefined;
    vi.stubGlobal("fetch", routeFetch(() => new Promise<Response>((resolve) => { resolveAnswer = resolve; })));
    renderHomePage();
    await flushAnswerUpdate();
    expect((screen.getByRole("combobox", { name: "施設" }) as HTMLSelectElement).value).toBe("facility-a");
    fireEvent.change(screen.getByRole("textbox", { name: "質問を入力" }), { target: { value: "質問" } });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));
    await waitFor(() => expect(screen.getByRole("status")).toBeTruthy());
    resolveAnswer?.(new Response(JSON.stringify({ answer: "遅れて届いた回答" }), { status: 200 }));
    await flushAnswerUpdate();
    expect(screen.getByText("遅れて届いた回答")).toBeTruthy();
    expect(screen.getByText("質問: 質問")).toBeTruthy();
  });

  it("keeps a question sent before the facilities load when the first facility is selected automatically", async () => {
    stubResizeObserver();
    let resolveFacilities: ((response: Response) => void) | undefined;
    let resolveAnswer: ((response: Response) => void) | undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) =>
        url.includes("/api/ai-question")
          ? new Promise<Response>((resolve) => { resolveAnswer = resolve; })
          : url.includes("/api/facilities")
            ? new Promise<Response>((resolve) => { resolveFacilities = resolve; })
            : Promise.resolve(new Response(JSON.stringify({ messages: ["not stubbed"] }), { status: 503 })),
      ),
    );
    renderHomePage();
    fireEvent.change(screen.getByRole("textbox", { name: "質問を入力" }), { target: { value: "質問" } });
    fireEvent.click(screen.getByRole("button", { name: "送信" }));
    await waitFor(() => expect(screen.getByRole("status")).toBeTruthy());

    resolveFacilities?.(new Response(JSON.stringify({ facilities: stubFacilities }), { status: 200 }));
    await flushAnswerUpdate();
    expect(screen.getByRole("status")).toBeTruthy();

    resolveAnswer?.(new Response(JSON.stringify({ answer: "施設読込後に届いた回答" }), { status: 200 }));
    await flushAnswerUpdate();
    expect(screen.getByText("施設読込後に届いた回答")).toBeTruthy();
    expect(screen.getByText("質問: 質問")).toBeTruthy();
  });
});
