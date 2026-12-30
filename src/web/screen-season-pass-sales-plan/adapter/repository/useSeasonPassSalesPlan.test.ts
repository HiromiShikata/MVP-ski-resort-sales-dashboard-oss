import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import marketTicketPrice from "../../../../worker/public-data/market-ticket-price.json";
import { APP_BASE_PATH } from "../../../../shared/app-path";
import { useSeasonPassSalesPlan } from "./useSeasonPassSalesPlan";

const reactState = vi.hoisted(() => ({ slots: [] as { value: unknown }[], cursor: 0 }));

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
  reactState.cursor = 0;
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
});
