import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Role } from "../../domain/auth/permission";
import type { WebFacility } from "../domain/facility";
import { APP_BASE_PATH } from "../../shared/app-path";
import { HomePage } from "./index";

const facility: WebFacility = {
  id: "hakuba-area",
  name: "白馬エリア",
  facilityType: "ski_resort",
  jmaAreaCode: "hakuba",
  createdAtIso: "2026-12-01T00:00:00.000Z",
};

const owner: Role = {
  id: "role-owner",
  name: "所有者",
  kind: "owner",
  facilityScope: "all",
  permissions: [],
};

const salesRecords = [
  {
    id: "sales-1",
    date: "2026-12-29",
    facilityId: facility.id,
    category: "lift_ticket" as const,
    salesYen: 12345678,
    visitorCount: 3456,
    createdAtIso: "2026-12-29T00:00:00.000Z",
  },
  {
    id: "sales-2",
    date: "2026-12-28",
    facilityId: facility.id,
    category: "lift_ticket" as const,
    salesYen: 9876543,
    visitorCount: 2345,
    createdAtIso: "2026-12-28T00:00:00.000Z",
  },
];

const advanceTickets = [
  { id: "ticket-1", facilityId: facility.id, purchaseDate: "2026-12-20", usageDate: "2026-12-30", ticketType: "full_day" as const, ticketCount: 4000, amountYen: 12345678, createdAtIso: "2026-12-20T00:00:00.000Z" },
  { id: "ticket-2", facilityId: facility.id, purchaseDate: "2026-12-18", usageDate: "2026-12-31", ticketType: "half_day" as const, ticketCount: 2345, amountYen: 9876543, createdAtIso: "2026-12-18T00:00:00.000Z" },
  { id: "ticket-3", facilityId: facility.id, purchaseDate: "2025-12-20", usageDate: "2025-12-30", ticketType: "full_day" as const, ticketCount: 1111, amountYen: 5555555, createdAtIso: "2025-12-20T00:00:00.000Z" },
];

const adRecords = [
  {
    facilityId: facility.id,
    recordDate: "2026-12-29",
    adCostYen: 1234567,
    impressionCount: 4567,
    clickCount: 3456,
    siteSessionCount: 2345,
    id: "ad-1",
    channel: "google",
    createdAtIso: "2026-12-29T00:00:00.000Z",
    updatedAtIso: "2026-12-29T00:00:00.000Z",
  },
  { id: "ad-2", facilityId: facility.id, recordDate: "2026-12-28", adCostYen: 987654, impressionCount: 7654, clickCount: 2345, siteSessionCount: 1234, channel: "google", createdAtIso: "2026-12-28T00:00:00.000Z", updatedAtIso: "2026-12-28T00:00:00.000Z" },
];

const weatherResponse = {
  today: "2026-12-30",
  observationStationName: "白馬",
  areaName: "長野県",
  days: [
    {
      date: "2026-12-30",
      kind: "observed",
      weather: "晴",
      temperatureMaxCelsius: 2,
      temperatureMinCelsius: -5,
      snowDepthCentimeters: 80,
    },
    { date: "2026-12-31", kind: "forecast", weather: "曇", temperatureMaxCelsius: 1, temperatureMinCelsius: -7, snowDepthCentimeters: 82 },
  ],
};

type RegistrationGuidanceUser = { id: string; loginId: string; displayName: string; role?: Role; registrationGuidanceReleased: boolean };

function renderHome(screenKey: string, role: Role | undefined = owner, facilityId: string | null = facility.id, registrationGuidanceReleased = true) {
  const query = facilityId === null ? "" : `?facility=${encodeURIComponent(facilityId)}`;
  window.history.replaceState({}, "", `${APP_BASE_PATH}/${screenKey}${query}`);
  return render(<HomePage user={{ id: "user-1", loginId: "login-1", displayName: "利用者", role, registrationGuidanceReleased } as RegistrationGuidanceUser} onLoggedOut={() => undefined} />);
}

function stubApi(options: {
  facilities?: WebFacility[];
  sales?: typeof salesRecords;
  tickets?: typeof advanceTickets;
  ads?: typeof adRecords;
  weather?: typeof weatherResponse | null;
  failures?: readonly string[];
  pending?: readonly string[];
  onAiQuestion?: (options?: RequestInit) => void;
}) {
  const failures = new Set(options.failures ?? []);
  const pending = new Set(options.pending ?? []);
  const fetchMock = vi.fn((url: string, request?: RequestInit) => {
    if (url.includes("/api/ai-question")) {
      options.onAiQuestion?.(request);
      return Promise.resolve(Response.json({ answer: "回答" }));
    }
    if (url.includes("/api/facilities")) return Promise.resolve(Response.json({ facilities: options.facilities ?? [facility] }));
    const endpoint = url.match(/\/api\/([^?]+)/)?.[1] ?? "";
    if (pending.has(endpoint)) return new Promise<Response>(() => undefined);
    if (failures.has(endpoint)) return Promise.resolve(Response.json({ messages: ["読み込みに失敗しました"] }, { status: 503 }));
    if (endpoint === "sales-records") return Promise.resolve(Response.json({ records: options.sales ?? salesRecords }));
    if (endpoint === "advance-tickets") return Promise.resolve(Response.json({ records: options.tickets ?? advanceTickets }));
    if (endpoint === "ad-site-access") return Promise.resolve(Response.json({ records: options.ads ?? adRecords }));
    if (endpoint === "weather") return Promise.resolve(Response.json(options.weather ?? weatherResponse));
    if (endpoint === "forecast") return Promise.resolve(Response.json({ areaName: "白馬エリア", days: [{ date: "2026-12-31", expectedYen: 120000, lowYen: 100000, highYen: 140000 }], factors: [] }));
    return Promise.resolve(Response.json({}));
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function stubDom() {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Object.defineProperty(HTMLElement.prototype, "innerText", {
    configurable: true,
    get() {
      return this.textContent ?? "";
    },
  });
}

function mainContent(): HTMLElement {
  return document.querySelector("main") as HTMLElement;
}

function screenContentWithoutAiPanel(): string {
  const content = mainContent().cloneNode(true) as HTMLElement;
  const panel = content.querySelector('aside[aria-label="AI に質問"]');
  if (!panel) throw new Error('AI panel not found');
  panel.remove();
  return content.textContent ?? "";
}

function exampleButtons(panel: HTMLElement): HTMLElement[] {
  return within(panel).getAllByRole("button").filter((button) => button.textContent !== "送信" && button.getAttribute("aria-label") !== "閉じる");
}

function assertOrdinaryQuestion(question: string): void {
  expect(question).not.toContain("「");
  expect(question).not.toContain("」");
  expect(question).not.toMatch(/教えて$/);
}

type QuestionContract = { question: string; answeringValues: readonly string[] };

const questionContracts: Record<string, readonly QuestionContract[]> = {
  "facility-comparison": [
    { question: "直近7日の売上の合計はいくらですか", answeringValues: ["2,222 万円"] },
    { question: "直近7日の来場者数の合計は何人ですか", answeringValues: ["5,801 人"] },
    { question: "売上がいちばん多い施設はどれですか", answeringValues: ["白馬エリア"] },
  ],
  "daily-sales-weather": [
    { question: "この期間の売上の合計はいくらですか", answeringValues: ["2,222.3 万円"] },
    { question: "売上がいちばん多いのはいつですか", answeringValues: ["12/29", "1,234.6 万円"] },
    { question: "12/30の天気は何ですか", answeringValues: ["晴"] },
  ],
  "advance-ticket-lead-time": [
    { question: "前売り券がいちばん多く買われているのは利用日の何日前ですか", answeringValues: ["8日以上前", "100%"] },
    { question: "今シーズンの前売り券の累計は何枚ですか", answeringValues: ["利用日", "6345"] },
    { question: "昨年の前売り券の累計は何枚でしたか", answeringValues: ["利用日", "1111"] },
  ],
  "ad-site-access": [
    { question: "費用がいちばん大きいチャネルはどれですか", answeringValues: ["Google 広告", "¥2,222,221"] },
    { question: "クリックがいちばん多いチャネルはどれですか", answeringValues: ["Google 広告", "5,801"] },
    { question: "表示回数がいちばん多いチャネルはどれですか", answeringValues: ["Google 広告", "12,221"] },
  ],
  "sales-registration": [
    { question: "いちばん新しい登録の日付はいつですか", answeringValues: ["2026-12-29"] },
    { question: "2026-12-29のリフト券の売上はいくらですか", answeringValues: ["12,345,678"] },
    { question: "2026-12-29のリフト券の来場者数は何人ですか", answeringValues: ["3,456"] },
  ],
  "facility-registration": [
    { question: "白馬エリアの施設種別は何ですか", answeringValues: ["スキー場"] },
    { question: "白馬エリアの予報区はどこですか", answeringValues: ["白馬エリア（長野県）"] },
    { question: "登録している施設はどれですか", answeringValues: ["白馬エリア"] },
  ],
  "advance-ticket-input": [
    { question: "いちばん新しい購入日はいつですか", answeringValues: ["2026-12-20"] },
    { question: "いちばん先の利用日はいつですか", answeringValues: ["2026-12-30"] },
    { question: "2026-12-20に購入した2026-12-30利用の券は何枚ですか", answeringValues: ["4000"] },
  ],
  "ad-site-access-input": [
    { question: "いちばん新しい登録の日付はいつですか", answeringValues: ["2026-12-29"] },
    { question: "2026-12-29のGoogle 広告の広告費はいくらですか", answeringValues: ["1,234,567"] },
    { question: "2026-12-29のGoogle 広告のサイトのアクセス数はいくつですか", answeringValues: ["2,345"] },
  ],
};

const baseExampleQuestions = ["施設別の売上を比較", "来場者数は？", "前年比は？"] as const;

function screenLabel(screenKey: string): string {
  if (screenKey === "facility-comparison") return "施設の比較";
  if (screenKey === "daily-sales-weather") return "日別・週別の売上と天気";
  if (screenKey === "advance-ticket-lead-time") return "前売り券のリードタイム";
  return "広告・サイトアクセスと売上";
}

const guidanceCases = [
  { screen: "facility-comparison", message: "施設と売上を登録すると、施設ごとの売上と来場者数を表示できます。", action: "施設の登録", target: "施設を登録" },
  { screen: "daily-sales-weather", message: "施設と売上を登録すると、日別・週別の売上と天気の関係を表示できます。", action: "施設の登録", target: "施設を登録" },
  { screen: "advance-ticket-lead-time", message: "施設と前売り券の販売を登録すると、利用日の何日前に売れたかを表示できます。", action: "施設の登録", target: "施設を登録" },
  { screen: "ad-site-access", message: "施設と広告・サイトアクセスを登録すると、広告費・サイト訪問・前売り購入の推移を表示できます。", action: "施設の登録", target: "施設を登録" },
] as const;

const recordEmptyMessages = {
  "facility-comparison": "売上を登録すると、施設ごとの売上と来場者数を表示できます。",
  "daily-sales-weather": "売上を登録すると、日別・週別の売上と天気の関係を表示できます。",
  "advance-ticket-lead-time": "前売り券の販売を入力すると、利用日の何日前に売れたかを表示できます。",
  "ad-site-access": "広告・サイトアクセスを入力すると、広告費・サイト訪問・前売り購入の推移を表示できます。",
} as const;

async function flushAsyncEffects(): Promise<void> {
  for (let flushIndex = 0; flushIndex < 3; flushIndex += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
}

describe("registration guidance through HomePage", () => {
  beforeEach(stubDom);
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it.each(guidanceCases)("shows the empty guidance for $screen", async ({ screen: screenKey, message, action, target }) => {
    stubApi({ facilities: [], sales: [] });
    renderHome(screenKey, owner, facility.id, true);
    await waitFor(() => expect(screen.getByRole("button", { name: screenLabel(screenKey) }).getAttribute("aria-current")).toBe("page"));
    await waitFor(() => expect(within(mainContent()).getByText(message)).toBeTruthy());
    fireEvent.click(within(mainContent()).getByRole("button", { name: action }));
    await waitFor(() => expect(screen.getAllByRole("heading", { name: target }).length).toBeGreaterThan(0));
  });

  it.each(guidanceCases)("hides registration guidance when the release switch is off on $screen", async ({ screen: screenKey, message }) => {
    stubApi({ facilities: [], sales: [], tickets: [], ads: [] });
    renderHome(screenKey, owner, null, false);
    await waitFor(() => expect(screen.getByRole("button", { name: screenLabel(screenKey) }).getAttribute("aria-current")).toBe("page"));
    await flushAsyncEffects();
    expect(within(mainContent()).queryByText(message)).toBeNull();
    expect(within(mainContent()).queryByRole("button", { name: "施設の登録" })).toBeNull();
  });

  it.each(guidanceCases)("keeps first-visit empty guidance after settling for $screen", async ({ screen: screenKey, message, action }) => {
    const fetchMock = stubApi({ facilities: [], sales: [] });
    renderHome(screenKey, owner, null);
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/api/facilities"))).toBe(true));
    await flushAsyncEffects();
    expect(within(mainContent()).getByText(message)).toBeTruthy();
    expect(within(mainContent()).getByRole("button", { name: action })).toBeTruthy();
  });

  it.each(guidanceCases)("hides the empty-state action when the registration screen is not permitted for $screen", async ({ screen: screenKey, message }) => {
    const role: Role = { id: "role-analysis", name: "分析担当", kind: "custom", facilityScope: "all", permissions: [{ area: screenKey as Role["permissions"][number]["area"], operation: "read" }] };
    stubApi({ facilities: [], sales: [] });
    renderHome(screenKey, role);
    await waitFor(() => expect(screen.getByRole("button", { name: screenLabel(screenKey) }).getAttribute("aria-current")).toBe("page"));
    await waitFor(() => expect(within(mainContent()).getByText(message)).toBeTruthy());
    expect(within(mainContent()).queryByRole("button", { name: "施設の登録" })).toBeNull();
  });

  it.each([
    { screen: "facility-comparison", message: "売上を登録すると、施設ごとの売上と来場者数を表示できます。", action: "売上の登録", target: "売上を入力して登録", data: { sales: [] } },
    { screen: "daily-sales-weather", message: "売上を登録すると、日別・週別の売上と天気の関係を表示できます。", action: "売上の登録", target: "売上を入力して登録", data: { sales: [] } },
    { screen: "advance-ticket-lead-time", message: "前売り券の販売を入力すると、利用日の何日前に売れたかを表示できます。", action: "前売り券の入力", target: "前売り券を登録", data: { tickets: [] } },
    { screen: "ad-site-access", message: "広告・サイトアクセスを入力すると、広告費・サイト訪問・前売り購入の推移を表示できます。", action: "広告・サイトアクセスの入力", target: "日ごとの広告とサイトアクセスを登録", data: { sales: salesRecords, ads: [], tickets: [] } },
  ])("shows guidance for a registered facility with no records and opens the matching input screen", async ({ screen: screenKey, message, action, target, data }) => {
    stubApi(data);
    renderHome(screenKey);
    await waitFor(() => expect(screen.getByRole("button", { name: screenLabel(screenKey) }).getAttribute("aria-current")).toBe("page"));
    await waitFor(() => expect(within(mainContent()).getByText(message)).toBeTruthy());
    fireEvent.click(within(mainContent()).getByRole("button", { name: action }));
    await waitFor(() => expect(screen.getAllByRole("heading", { name: target }).length).toBeGreaterThan(0));
  });

  it.each(guidanceCases)("removes guidance when data exists on $screen", async ({ screen: screenKey, message }) => {
    stubApi({});
    renderHome(screenKey);
    await waitFor(() => expect(screen.getByRole("button", { name: screenLabel(screenKey) }).getAttribute("aria-current")).toBe("page"));
    await waitFor(() => expect(within(mainContent()).queryByText(message)).toBeNull());
  });

  it.each([
    { screen: "facility-comparison", endpoint: "sales-records", facilityMessage: guidanceCases[0].message, recordMessage: recordEmptyMessages["facility-comparison"] },
    { screen: "daily-sales-weather", endpoint: "sales-records", facilityMessage: guidanceCases[1].message, recordMessage: recordEmptyMessages["daily-sales-weather"] },
    { screen: "advance-ticket-lead-time", endpoint: "advance-tickets", facilityMessage: guidanceCases[2].message, recordMessage: recordEmptyMessages["advance-ticket-lead-time"] },
    { screen: "ad-site-access", endpoint: "ad-site-access", facilityMessage: guidanceCases[3].message, recordMessage: recordEmptyMessages["ad-site-access"] },
  ])("does not show guidance while $screen data is loading", async ({ screen: screenKey, endpoint, facilityMessage, recordMessage }) => {
    const fetchMock = stubApi({ pending: [endpoint] });
    renderHome(screenKey);
    await waitFor(() => expect(screen.getByRole("button", { name: screenLabel(screenKey) }).getAttribute("aria-current")).toBe("page"));
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes(`/api/${endpoint}`))).toBe(true));
    expect(mainContent().textContent).not.toContain(facilityMessage);
    expect(mainContent().textContent).not.toContain(recordMessage);
  });

  it.each([
    { screen: "facility-comparison", endpoint: "sales-records", facilityMessage: guidanceCases[0].message, recordMessage: recordEmptyMessages["facility-comparison"] },
    { screen: "daily-sales-weather", endpoint: "sales-records", facilityMessage: guidanceCases[1].message, recordMessage: recordEmptyMessages["daily-sales-weather"] },
    { screen: "advance-ticket-lead-time", endpoint: "advance-tickets", facilityMessage: guidanceCases[2].message, recordMessage: recordEmptyMessages["advance-ticket-lead-time"] },
    { screen: "ad-site-access", endpoint: "ad-site-access", facilityMessage: guidanceCases[3].message, recordMessage: recordEmptyMessages["ad-site-access"] },
  ])("does not show guidance after a non-ok response on $screen", async ({ screen: screenKey, endpoint, facilityMessage, recordMessage }) => {
    const fetchMock = stubApi({ failures: [endpoint] });
    renderHome(screenKey);
    await waitFor(() => expect(screen.getByRole("button", { name: screenLabel(screenKey) }).getAttribute("aria-current")).toBe("page"));
    const panel = await screen.findByRole("complementary", { name: "AI に質問" });
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes(`/api/${endpoint}`))).toBe(true));
    await flushAsyncEffects();
    expect(mainContent().textContent).not.toContain(facilityMessage);
    expect(mainContent().textContent).not.toContain(recordMessage);
    expect(exampleButtons(panel)).toHaveLength(0);
  });

  it("keeps observed weather visible while daily sales are empty", async () => {
    stubApi({ sales: [], weather: weatherResponse });
    renderHome("daily-sales-weather");
    await waitFor(() => expect(within(mainContent()).getByText(/天気：気象庁 白馬/)).toBeTruthy());
    await waitFor(() => expect(within(mainContent()).getByText("売上を登録すると、日別・週別の売上と天気の関係を表示できます。")).toBeTruthy());
  });

  it("does not show daily guidance while weather is loading with no sales", async () => {
    const fetchMock = stubApi({ sales: [], pending: ["weather"] });
    renderHome("daily-sales-weather");
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/api/sales-records"))).toBe(true));
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/api/weather"))).toBe(true));
    await flushAsyncEffects();
    expect(mainContent().textContent).not.toContain("売上を登録すると、日別・週別の売上と天気の関係を表示できます。");
  });

  it("does not show daily guidance when weather loading fails with no sales", async () => {
    const fetchMock = stubApi({ sales: [], failures: ["weather"] });
    renderHome("daily-sales-weather");
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/api/sales-records"))).toBe(true));
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/api/weather"))).toBe(true));
    await flushAsyncEffects();
    expect(mainContent().textContent).not.toContain("売上を登録すると、日別・週別の売上と天気の関係を表示できます。");
  });

  it("clears comparison guidance and previous examples while the switched facility sales fetch is pending", async () => {
    const firstFacility = facility;
    const secondFacility = { ...facility, id: "second-facility", name: "第二施設" };
    stubApi({ facilities: [firstFacility, secondFacility] });
    const view = renderHome("facility-comparison", owner, firstFacility.id);
    const panel = await screen.findByRole("complementary", { name: "AI に質問" });
    await waitFor(() => expect(exampleButtons(panel)).toHaveLength(3));
    const previousExamples = exampleButtons(panel).map((button) => button.textContent ?? "");

    const switchedFetchMock = stubApi({ facilities: [firstFacility, secondFacility], pending: ["sales-records"] });
    window.history.replaceState({}, "", `${APP_BASE_PATH}/facility-comparison?facility=${secondFacility.id}`);
    window.dispatchEvent(new PopStateEvent("popstate"));
    view.rerender(<HomePage user={{ id: "user-1", loginId: "login-1", displayName: "利用者", role: owner, registrationGuidanceReleased: true } as RegistrationGuidanceUser} onLoggedOut={() => undefined} />);

    await waitFor(() => expect(switchedFetchMock.mock.calls.some(([url]) => String(url).includes("/api/sales-records"))).toBe(true));
    await waitFor(() => expect(exampleButtons(panel)).toHaveLength(0));
    expect(within(mainContent()).queryByText(guidanceCases[0].message)).toBeNull();
    expect(within(mainContent()).queryByText(recordEmptyMessages["facility-comparison"])).toBeNull();
    for (const previousExample of previousExamples) expect(exampleButtons(panel).map((button) => button.textContent)).not.toContain(previousExample);
  });
});

describe("AI question examples from screen values", () => {
  beforeEach(stubDom);
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it.each(Object.entries(questionContracts))("publishes the exact value-backed examples for %s", async (screenKey, contract) => {
    const requests: RequestInit[] = [];
    stubApi({ onAiQuestion: (request) => { if (request) requests.push(request); } });
    renderHome(screenKey, owner, facility.id, true);
    const panel = screen.getByRole("complementary", { name: "AI に質問" });
    const getExamples = () => exampleButtons(panel);
    await waitFor(() => expect(getExamples().map((button) => button.textContent)).toEqual(contract.map(({ question }) => question)));
    const visibleContent = screenContentWithoutAiPanel();
    for (const [exampleIndex, { answeringValues }] of contract.entries()) {
      const example = getExamples()[exampleIndex];
      expect(example.textContent).toBe(contract[exampleIndex]?.question);
      assertOrdinaryQuestion(example.textContent ?? "");
      for (const value of answeringValues) expect(visibleContent).toContain(value);
      const requestCountBeforeClick = requests.length;
      fireEvent.click(example);
      await waitFor(() => expect(requests.length).toBeGreaterThan(requestCountBeforeClick));
      const payload = JSON.parse(String(requests.at(-1)?.body)) as { screenContext: string };
      for (const value of answeringValues) expect(payload.screenContext).toContain(value);
    }
  });

  it.each(["sales-registration", "facility-registration", "advance-ticket-input", "ad-site-access-input"])("publishes the base examples when registration guidance is off on %s", async (screenKey) => {
    stubApi({});
    renderHome(screenKey, owner, facility.id, false);
    const panel = screen.getByRole("complementary", { name: "AI に質問" });
    await waitFor(() => expect(exampleButtons(panel).map((button) => button.textContent)).toEqual(baseExampleQuestions));
  });

  it.each(["facility-comparison", "daily-sales-weather", "advance-ticket-lead-time", "ad-site-access"])("matches the base branch by offering the base examples when registration guidance is off on %s", async (screenKey) => {
    stubApi({});
    renderHome(screenKey, owner, facility.id, false);
    const panel = screen.getByRole("complementary", { name: "AI に質問" });
    await waitFor(() => expect(exampleButtons(panel).map((button) => button.textContent)).toEqual(baseExampleQuestions));
  });

  it("publishes no examples for the four empty screens", async () => {
    for (const screenKey of ["facility-comparison", "daily-sales-weather", "advance-ticket-lead-time", "ad-site-access"]) {
      cleanup();
      const fetchMock = stubApi({ facilities: [], sales: [], tickets: [], ads: [] });
      renderHome(screenKey, owner, null);
      await waitFor(() => expect(screen.getByRole("complementary", { name: "AI に質問" })).toBeTruthy());
      await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/api/facilities"))).toBe(true));
      await waitFor(() => {
        const buttons = within(screen.getByRole("complementary", { name: "AI に質問" })).getAllByRole("button");
        expect(buttons.filter((button) => button.textContent !== "送信" && button.getAttribute("aria-label") !== "閉じる")).toHaveLength(0);
      });
      vi.unstubAllGlobals();
      stubDom();
    }
  });

  it.each([
    "facility-comparison",
    "daily-sales-weather",
    "advance-ticket-lead-time",
    "ad-site-access",
    "ai-sales-forecast",
    "sales-registration",
    "facility-registration",
    "advance-ticket-input",
    "ad-site-access-input",
  ])("publishes no examples on %s without screen values", async (screenKey) => {
    stubApi({ facilities: [], sales: [], tickets: [], ads: [] });
    renderHome(screenKey);
    const panel = await screen.findByRole("complementary", { name: "AI に質問" });
    await waitFor(() => expect(exampleButtons(panel)).toHaveLength(0));
  });

  it("changes the three examples when the open screen changes", async () => {
    stubApi({});
    renderHome("facility-comparison");
    const panel = await screen.findByRole("complementary", { name: "AI に質問" });
    await waitFor(() => expect(exampleButtons(panel)).toHaveLength(3));
    const comparisonExamples = exampleButtons(panel).map((button) => button.textContent);
    fireEvent.click(screen.getByRole("button", { name: "日別・週別の売上と天気" }));
    await waitFor(() => expect(within(screen.getByRole("complementary", { name: "AI に質問" })).getAllByRole("button").filter((button) => button.textContent !== "送信" && button.getAttribute("aria-label") !== "閉じる")).toHaveLength(3));
    const dailyExamples = within(screen.getByRole("complementary", { name: "AI に質問" })).getAllByRole("button").filter((button) => button.textContent !== "送信" && button.getAttribute("aria-label") !== "閉じる").map((button) => button.textContent);
    expect(dailyExamples).not.toEqual(comparisonExamples);
  });

  it("offers daily examples from past sales when the latest day has no weather", async () => {
    const fetchMock = stubApi({ sales: salesRecords, weather: { ...weatherResponse, days: [] } });
    renderHome("daily-sales-weather");
    const panel = await screen.findByRole("complementary", { name: "AI に質問" });
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/api/sales-records"))).toBe(true));
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/api/weather"))).toBe(true));
    await flushAsyncEffects();
    await waitFor(() => expect(exampleButtons(panel)).toHaveLength(3));
    for (const button of exampleButtons(panel)) expect(button.textContent).not.toContain("「」");
  });

  it.each([
    { screen: "advance-ticket-lead-time", endpoint: "advance-tickets", data: { tickets: advanceTickets } },
    { screen: "ad-site-access", endpoint: "ad-site-access", data: { ads: adRecords, tickets: [] } },
  ])("does not publish empty values for partial data on $screen", async ({ screen: screenKey, endpoint, data }) => {
    const fetchMock = stubApi(data);
    renderHome(screenKey);
    const panel = await screen.findByRole("complementary", { name: "AI に質問" });
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes(`/api/${endpoint}`))).toBe(true));
    await flushAsyncEffects();
    await waitFor(() => expect([0, 3]).toContain(exampleButtons(panel).length));
    const examples = exampleButtons(panel).map((button) => button.textContent ?? "");
    expect(examples.every((example) => !example.includes("「」"))).toBe(true);
    expect(new Set(examples).size).toBe(examples.length);
  });

  it.each(["advance-ticket-lead-time", "ad-site-access"])("does not retain previous facility guidance or examples while %s switches facility", async (screenKey) => {
    const firstFacility = facility;
    const secondFacility = { ...facility, id: "second-facility", name: "第二施設" };
    stubApi({ facilities: [firstFacility, secondFacility] });
    const view = renderHome(screenKey, owner, firstFacility.id);
    const panel = await screen.findByRole("complementary", { name: "AI に質問" });
    await waitFor(() => expect(exampleButtons(panel)).toHaveLength(3));

    stubApi({ facilities: [firstFacility, secondFacility], pending: [screenKey === "advance-ticket-lead-time" ? "advance-tickets" : "ad-site-access"] });
    window.history.replaceState({}, "", `${APP_BASE_PATH}/${screenKey}?facility=${secondFacility.id}`);
    view.rerender(<HomePage user={{ id: "user-1", loginId: "login-1", displayName: "利用者", role: owner, registrationGuidanceReleased: true } as RegistrationGuidanceUser} onLoggedOut={() => undefined} />);

    await waitFor(() => expect(within(mainContent()).queryByText(guidanceCases.find((testCase) => testCase.screen === screenKey)?.message ?? "")).toBeNull());
  });

  it("never inserts comparison record guidance before or after delayed registered sales settle", async () => {
    const message = recordEmptyMessages["facility-comparison"];
    const fetchMock = stubApi({ facilities: [facility], sales: salesRecords });
    const defaultFetch = fetchMock.getMockImplementation();
    if (!defaultFetch) throw new Error("stubApi did not provide a fetch implementation");
    let resolveSales: (response: Response) => void = () => undefined;
    const delayedSales = new Promise<Response>((resolve) => { resolveSales = resolve; });
    fetchMock.mockImplementation((url, request) => url.includes("/api/sales-records") ? delayedSales : defaultFetch(url, request));
    const sightings: string[] = [];
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node.textContent?.includes(message)) sightings.push(message);
        }
      }
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true });

    renderHome("facility-comparison", owner, null);
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/api/sales-records"))).toBe(true));
    await flushAsyncEffects();
    expect(document.body.textContent).not.toContain(message);

    resolveSales(Response.json({ records: salesRecords }));
    const panel = await screen.findByRole("complementary", { name: "AI に質問" });
    await waitFor(() => expect(exampleButtons(panel)).toHaveLength(3));
    observer.disconnect();
    expect(sightings).toHaveLength(0);
    expect(mainContent().textContent).not.toContain(message);
  });

  it("does not show ad-site guidance while sales are pending", async () => {
    const fetchMock = stubApi({ ads: [], tickets: [], pending: ["sales-records"] });
    renderHome("ad-site-access");
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/api/sales-records"))).toBe(true));
    await flushAsyncEffects();
    expect(mainContent().textContent).not.toContain(recordEmptyMessages["ad-site-access"]);
  });

  it("does not show ad-site guidance when sales loading fails", async () => {
    const fetchMock = stubApi({ ads: [], tickets: [], failures: ["sales-records"] });
    renderHome("ad-site-access");
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/api/sales-records"))).toBe(true));
    await flushAsyncEffects();
    expect(mainContent().textContent).not.toContain(recordEmptyMessages["ad-site-access"]);
  });

  it("keeps every forecast example label and value visible in the forecast screen", async () => {
    const forecastSales = [
      { ...salesRecords[0], salesYen: 1234567 },
      { ...salesRecords[1], id: "sales-3", date: "2026-12-27", salesYen: 1456789 },
      { ...salesRecords[1], id: "sales-4", date: "2026-12-26", salesYen: 1496298 },
    ];
    const requests: RequestInit[] = [];
    const fetchMock = stubApi({ sales: forecastSales, onAiQuestion: (request) => { if (request) requests.push(request); } });
    const defaultFetch = fetchMock.getMockImplementation();
    if (!defaultFetch) throw new Error("stubApi did not provide a fetch implementation");
    fetchMock.mockImplementation((url, request) => url.includes("/api/forecast")
      ? Promise.resolve(Response.json({
        areaName: "白馬エリア",
        days: [{ date: "2026-12-31", expectedYen: 4187654, lowYen: 3900123, highYen: 4456789 }],
        factors: [],
      }))
      : defaultFetch(url, request));
    renderHome("facility-comparison");
    fireEvent.click(screen.getByRole("button", { name: "AI売上予測" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "AI売上予測" }).getAttribute("aria-current")).toBe("page"));
    await waitFor(() => expect(mainContent().textContent).toContain("予測範囲"));
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/api/sales-records"))).toBe(true));
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/api/forecast"))).toBe(true));
    const panel = await screen.findByRole("complementary", { name: "AI に質問" });
    const contract: readonly QuestionContract[] = [
      { question: "来週の予測売上はいくらですか", answeringValues: ["419 万円"] },
      { question: "来週の予測の範囲はいくらからいくらですか", answeringValues: ["390〜446 万円（80%）"] },
      { question: "来週の予測はいつからいつまでですか", answeringValues: ["12/31〜12/31"] },
    ];
    await waitFor(() => expect(exampleButtons(panel).map((button) => button.textContent)).toEqual(contract.map(({ question }) => question)));
    const content = screenContentWithoutAiPanel();
    for (const [index, { question, answeringValues }] of contract.entries()) {
      const button = exampleButtons(panel)[index];
      expect(button.textContent).toBe(question);
      assertOrdinaryQuestion(button.textContent ?? "");
      for (const value of answeringValues) expect(content).toContain(value);
      const requestCountBeforeClick = requests.length;
      fireEvent.click(button);
      await waitFor(() => expect(requests.length).toBeGreaterThan(requestCountBeforeClick));
      const payload = JSON.parse(String(requests.at(-1)?.body)) as { screenContext: string };
      for (const value of answeringValues) expect(payload.screenContext).toContain(value);
    }
  });
});
