import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import marketTicketPrice from "../../../../worker/public-data/market-ticket-price.json";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import { useSeasonPassSalesPlan } from "./useSeasonPassSalesPlan";
const ticketTierSalesLimits = { seasonCharacters: 10, tierNameCharacters: 100, saleDateCharacters: 10, perksCharacters: 500, csvDataRows: 5000, requestBodyBytes: 2 * 1024 * 1024 } as const;

const reactState = vi.hoisted(() => ({ slots: [] as { value: unknown }[], cursor: 0 }));

function resetRenderCursor(): void {
  reactState.cursor = 0;
}

vi.mock("react", () => ({
  useState<T>(initial: T) {
    const index = reactState.cursor;
    reactState.cursor += 1;
    if (reactState.slots[index] === undefined) reactState.slots[index] = { value: initial };
    const slot = reactState.slots[index];
    const setValue = (next: T | ((previous: T) => T)) => {
      slot.value = typeof next === "function" ? (next as (previous: T) => T)(slot.value as T) : next;
    };
    return [slot.value as T, setValue] as const;
  },
  useCallback<T>(callback: T) {
    return callback;
  },
  useEffect(effect: () => void) {
    effect();
  },
}));

const flushMicrotasks = () => new Promise((resolve) => setTimeout(resolve, 0));

function useSalesPlanUnderTest(facilityId: string) {
  resetRenderCursor();
  return useSeasonPassSalesPlan(facilityId);
}

describe("useSeasonPassSalesPlan", () => {
  beforeEach(() => {
    reactState.slots.length = 0;
    reactState.cursor = 0;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    {
      name: "without a facility",
      facilityId: "",
      marketResponse: () => Promise.resolve(Response.json(marketTicketPrice)),
      expectedMarket: marketTicketPrice,
      expectedError: null,
      expectedUrls: [`${APP_BASE_PATH}/api/market-ticket-price`],
    },
    {
      name: "with a facility",
      facilityId: "facility-a",
      marketResponse: () => Promise.resolve(Response.json(marketTicketPrice)),
      expectedMarket: marketTicketPrice,
      expectedError: null,
      expectedUrls: [
        `${APP_BASE_PATH}/api/ticket-tier-sales?facilityId=facility-a`,
        `${APP_BASE_PATH}/api/market-ticket-price`,
      ],
    },
    {
      name: "without a facility when the market request fails",
      facilityId: "",
      marketResponse: () => Promise.resolve(new Response(null, { status: 503 })),
      expectedMarket: null,
      expectedError: "データを取得できません",
      expectedUrls: [`${APP_BASE_PATH}/api/market-ticket-price`],
    },
  ])("loads market data $name", async ({ facilityId, marketResponse, expectedMarket, expectedError, expectedUrls }) => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/api/market-ticket-price")) return marketResponse();
      if (url.includes("/api/ticket-tier-sales")) return Promise.resolve(Response.json({ records: [] }));
      return Promise.resolve(new Response(null, { status: 404 }));
    });
    vi.stubGlobal("fetch", fetchMock);

    useSalesPlanUnderTest(facilityId);
    await flushMicrotasks();

    expect(reactState.slots[0]?.value).toEqual([]);
    expect(reactState.slots[1]?.value).toEqual(expectedMarket);
    expect(reactState.slots[2]?.value).toBe(false);
    expect(reactState.slots[3]?.value).toBe(expectedError);
    expect(fetchMock.mock.calls.map(([input]) => String(input))).toEqual(expectedUrls);
    if (!facilityId) {
      expect(fetchMock.mock.calls.some(([input]) => String(input).includes("/api/ticket-tier-sales"))).toBe(false);
    }
  });

  it("replaces the records with the new facility's records when the facility changes", async () => {
    const salesRecord = (facilityId: string, tierName: string) => ({ facilityId, ticketType: "season_pass", season: "2025-26", tierName, saleDate: "2025-10-01", priceYen: 10000, perks: "", ticketCount: 1, quantityLimit: 10 });
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/api/market-ticket-price")) return Promise.resolve(Response.json(marketTicketPrice));
        const facilityId = url.includes("facility-b") ? "facility-b" : "facility-a";
        return Promise.resolve(Response.json({ records: [salesRecord(facilityId, facilityId === "facility-b" ? "通常" : "早割")] }));
      }),
    );

    useSalesPlanUnderTest("facility-a");
    await flushMicrotasks();
    expect(reactState.slots[0]?.value).toEqual([salesRecord("facility-a", "早割")]);

    useSalesPlanUnderTest("facility-b");
    await flushMicrotasks();
    expect(reactState.slots[0]?.value).toEqual([salesRecord("facility-b", "通常")]);
    expect(reactState.slots[1]?.value).toEqual(marketTicketPrice);
    expect(reactState.slots[2]?.value).toBe(false);
    expect(reactState.slots[3]?.value).toBe(null);
  });

  it("clears the error of a failed facility when the facility changes to none", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/api/market-ticket-price")) return Promise.resolve(Response.json(marketTicketPrice));
        return Promise.resolve(new Response(null, { status: 503 }));
      }),
    );
    useSalesPlanUnderTest("facility-a");
    await flushMicrotasks();
    expect(reactState.slots[3]?.value).toBe("データを取得できません");

    const fetchMock = vi.fn((input: RequestInfo | URL) => Promise.resolve(String(input).endsWith("/api/market-ticket-price") ? Response.json(marketTicketPrice) : new Response(null, { status: 404 })));
    vi.stubGlobal("fetch", fetchMock);
    useSalesPlanUnderTest("");
    await flushMicrotasks();
    expect(reactState.slots[0]?.value).toEqual([]);
    expect(reactState.slots[1]?.value).toEqual(marketTicketPrice);
    expect(reactState.slots[2]?.value).toBe(false);
    expect(reactState.slots[3]?.value).toBe(null);
    expect(fetchMock.mock.calls.map(([input]) => String(input))).toEqual([`${APP_BASE_PATH}/api/market-ticket-price`]);
  });

  it.each([
    ["tierName", "tierNameCharacters"],
    ["perks", "perksCharacters"],
  ] as const)("does not POST a record over the %s limit", async (field, limitKey) => {
    const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(Response.json({ records: [] })));
    vi.stubGlobal("fetch", fetchMock);
    const record = {
      facilityId: "facility-a", ticketType: "season_pass" as const, season: "2025-26",
      tierName: "早割", saleDate: "2025-10-01", priceYen: 10000, perks: "", ticketCount: 1, quantityLimit: 10,
      [field]: "あ".repeat(ticketTierSalesLimits[limitKey] + 1),
    };
    const repository = useSalesPlanUnderTest("facility-a");
    await expect(repository.createRecord(record)).rejects.toThrow(
      field === "tierName" ? "段階は100文字以内で入力してください" : "特典は500文字以内で入力してください",
    );
    expect(fetchMock.mock.calls.some(([, options]) => options?.method === "POST")).toBe(false);
  });

  it.each([
    ["season", "seasonCharacters"],
    ["tierName", "tierNameCharacters"],
    ["saleDate", "saleDateCharacters"],
    ["perks", "perksCharacters"],
  ] as const)("POSTs a record exactly at the %s limit", async (field, limitKey) => {
    const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(Response.json({ records: [] })));
    vi.stubGlobal("fetch", fetchMock);
    const record = {
      facilityId: "facility-a", ticketType: "season_pass" as const, season: "2025-26",
      tierName: "早割", saleDate: "2025-10-01", priceYen: 10000, perks: "", ticketCount: 1, quantityLimit: 10,
      [field]: "あ".repeat(ticketTierSalesLimits[limitKey]),
    };
    await useSalesPlanUnderTest("facility-a").createRecord(record);
    expect(fetchMock.mock.calls.some(([, options]) => options?.method === "POST")).toBe(true);
  });

  it("maps server messages when creating a record", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ records: [] }))
      .mockResolvedValueOnce(Response.json(marketTicketPrice))
      .mockResolvedValueOnce(Response.json({ error: "invalid_request", messages: ["販売日は10文字以内で入力してください"] }, { status: 400 }));
    vi.stubGlobal("fetch", fetchMock);
    const repository = useSalesPlanUnderTest("facility-a");
    await expect(repository.createRecord({
      facilityId: "facility-a", ticketType: "season_pass", season: "2025-26", tierName: "早割",
      saleDate: "2025-10-01", priceYen: 10000, perks: "", ticketCount: 1, quantityLimit: 10,
    })).rejects.toThrow("販売日は10文字以内で入力してください");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("uses the fallback error when the record server response has no messages", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ records: [] }))
      .mockResolvedValueOnce(Response.json(marketTicketPrice))
      .mockResolvedValueOnce(new Response(null, { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);
    const repository = useSalesPlanUnderTest("facility-a");
    await expect(repository.createRecord({
      facilityId: "facility-a", ticketType: "season_pass", season: "2025-26", tierName: "早割",
      saleDate: "2025-10-01", priceYen: 10000, perks: "", ticketCount: 1, quantityLimit: 10,
    })).rejects.toThrow("販売記録を保存できません");
  });

  it("sets local CSV errors without POSTing when the row limit is exceeded", async () => {
    const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(Response.json({ records: [] })));
    vi.stubGlobal("fetch", fetchMock);
    const header = "券の種類,シーズン,段階,販売日,価格,特典,販売枚数,販売数の上限";
    const row = "シーズン券,2025-26,早割,2025-10-01,10000,,1,";
    const repository = useSalesPlanUnderTest("facility-a");
    await repository.importCsv(`${header}\n${Array.from({ length: ticketTierSalesLimits.csvDataRows + 1 }, () => row).join("\n")}\n`);
    expect(useSalesPlanUnderTest("facility-a").csvErrors).toEqual([{ line: 5002, reason: "CSVのデータは5,000行までです" }]);
    expect(fetchMock.mock.calls.some(([, options]) => options?.method === "POST")).toBe(false);
  });

  it("sets a line-one CSV error without POSTing when the JSON body is too large", async () => {
    const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(Response.json({ records: [] })));
    vi.stubGlobal("fetch", fetchMock);
    const repository = useSalesPlanUnderTest("facility-a");
    await repository.importCsv("あ".repeat(ticketTierSalesLimits.requestBodyBytes));
    expect(useSalesPlanUnderTest("facility-a").csvErrors).toEqual([{ line: 1, reason: "送信する内容が大きすぎます。2MB以内にしてください" }]);
    expect(fetchMock.mock.calls.some(([, options]) => options?.method === "POST")).toBe(false);
  });

  it("keeps server CSV errors and records a server payload error", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ records: [] }))
      .mockResolvedValueOnce(Response.json(marketTicketPrice))
      .mockResolvedValueOnce(Response.json({ error: "payload_too_large", messages: ["送信する内容が大きすぎます。2MB以内にしてください"], errors: [{ line: 1, reason: "送信する内容が大きすぎます。2MB以内にしてください" }] }, { status: 413 }));
    vi.stubGlobal("fetch", fetchMock);
    const repository = useSalesPlanUnderTest("facility-a");
    await repository.importCsv("券の種類,シーズン");
    expect(useSalesPlanUnderTest("facility-a").csvErrors).toEqual([{ line: 1, reason: "送信する内容が大きすぎます。2MB以内にしてください" }]);
  });
});
