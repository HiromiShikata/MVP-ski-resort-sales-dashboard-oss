import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Facility } from "../../domain/facility/facility";
import type { SalesRecord } from "../../domain/sales-record/sales-record";
import type { AdvanceTicketRecord } from "../../domain/advance-ticket/advance-ticket";
import { jmaForecastNaganoFixture } from "../../domain/weather/fixtures/jma-forecast-nagano";
import { jmaDailyHakubaFixture } from "../../domain/weather/fixtures/jma-daily-hakuba-2025-12";
import { jmaDailyNaganoFixture } from "../../domain/weather/fixtures/jma-daily-nagano-2026-12";
import type { Env } from "../index";
import type { Role } from "../../domain/auth/permission";
import { handleGetForecast } from "./handler";

const state = vi.hoisted(() => ({
  role: {
    id: "super_admin",
    name: "SuperAdmin",
    kind: "super_admin",
    facilityScope: "all",
    permissions: [],
  } as Role,
  assignedFacilityIds: [] as string[],
  sales: [] as SalesRecord[],
  advanceTickets: [] as AdvanceTicketRecord[],
  cache: new Map<string, { modelId: string; body: string }>(),
  facilities: [] as Facility[],
  usageLimits: [] as number[],
}));

vi.mock("../session/find-authenticated-user", () => ({
  findAuthenticatedUser: vi.fn(() =>
    Promise.resolve({
      id: "user-1",
      loginId: "demo",
      displayName: "デモ",
      tenantId: "tenant-1",
      tenantName: "テナント",
      role: state.role,
    }),
  ),
}));

vi.mock("../../adapter/d1/D1PermissionGrantRepository", () => ({
  D1PermissionGrantRepository: class {
    async findAll() {
      return [];
    }
  },
}));

vi.mock("../../adapter/d1/D1UserFacilityAssignmentRepository", () => ({
  D1UserFacilityAssignmentRepository: class {
    async findAssignedFacilityIds() {
      return state.assignedFacilityIds;
    }
  },
}));

vi.mock("../../adapter/d1/D1FacilityRepository", () => ({
  D1FacilityRepository: class {
    async findById(facilityId: string) {
      return (
        state.facilities.find((facility) => facility.id === facilityId) ?? null
      );
    }
  },
}));

vi.mock("../../adapter/d1/D1SalesRecordRepository", () => ({
  D1SalesRecordRepository: class {
    async findByFacilityId() {
      return state.sales;
    }
  },
}));

vi.mock("../../adapter/d1/D1AdvanceTicketRecordRepository", () => ({
  D1AdvanceTicketRecordRepository: class {
    async findByFacilityId() {
      return state.advanceTickets;
    }
  },
}));

vi.mock("../../adapter/d1/D1AiExplanationCacheRepository", () => ({
  D1AiExplanationCacheRepository: class {
    async find(facilityId: string, forecastDate: string) {
      return state.cache.get(`${facilityId}|${forecastDate}`) ?? null;
    }

    async insert(
      facilityId: string,
      forecastDate: string,
      explanation: { modelId: string; body: string },
    ) {
      state.cache.set(`${facilityId}|${forecastDate}`, explanation);
    }
  },
}));

const facility: Facility = {
  id: "facility-a",
  tenantId: "tenant-1",
  name: "北の森スキー場",
  facilityType: "ski_resort",
  jmaAreaCode: "200000",
  createdAtIso: "2026-12-01T00:00:00.000Z",
};
const now = new Date("2026-12-22T03:00:00.000Z");

/** Four weeks of daily totals where each weekday has its own fixed value, ending the day before "today" (JST). */
function fourWeeksOfSales(): SalesRecord[] {
  const records: SalesRecord[] = [];
  for (let offset = 1; offset <= 28; offset += 1) {
    const date = new Date(
      Date.parse("2026-12-22T00:00:00.000Z") - offset * 24 * 60 * 60 * 1000,
    )
      .toISOString()
      .slice(0, 10);
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    records.push({
      id: `sale-${offset}`,
      facilityId: "facility-a",
      date,
      category: "lift_ticket",
      salesYen: 1000 + weekday * 100,
      visitorCount: null,
      createdAtIso: "2026-12-01T00:00:00.000Z",
    });
  }
  return records;
}

function request(facilityId = "facility-a") {
  return new Request(
    `https://example.test/api/forecast?facilityId=${facilityId}`,
  );
}

function env(ai?: Env["AI"], options: { workersAiDailyQuotaAvailable: boolean } = { workersAiDailyQuotaAvailable: true }): Env {
  const DB = {
    prepare: (sql: string) => ({
      bind: (...args: unknown[]) => ({
        first: async () => {
          if (sql.includes("ai_question_usage")) {
            state.usageLimits.push(Number(args[2]));
            return options.workersAiDailyQuotaAvailable ? { count: 1 } : null;
          }
          const facilityId = String(args[0]);
          return state.facilities.some((facility) => facility.id === facilityId) ? { tenant_id: "tenant-1" } : null;
        },
        all: async () => ({ results: [] }),
      }),
    }),
  } as unknown as D1Database;
  return { DB, ASSETS: {} as Fetcher, AI: ai } as unknown as Env;
}

describe("handleGetForecast", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(now);
    state.role = {
      id: "super_admin",
      name: "SuperAdmin",
      kind: "super_admin",
      facilityScope: "all",
      permissions: [],
    };
    state.assignedFacilityIds = [];
    state.sales = fourWeeksOfSales();
    state.advanceTickets = [];
    state.cache = new Map();
    state.usageLimits = [];
    state.facilities = [facility];
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 503 }))),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("returns the statistical forecast with the model's explanation and caches one call per facility per day", async () => {
    const run = vi.fn(async () => ({
      response: "週末に向けて来場が増える見込みです。",
    }));

    const first = await handleGetForecast(request(), env({ run }));
    const body = (await first.json()) as {
      forecastDate: string;
      days: {
        date: string;
        expectedYen: number;
        lowYen: number;
        highYen: number;
      }[];
      explanation: { modelId: string; body: string | null };
    };

    expect(first.status).toBe(200);
    expect(body.forecastDate).toBe("2026-12-22");
    expect(body.days).toHaveLength(7);
    expect(body.days[0]).toEqual({
      date: "2026-12-23",
      expectedYen: 1300,
      lowYen: 1300,
      highYen: 1300,
      weatherShiftYen: null,
    });
    expect(body.explanation).toEqual({
      modelId: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
      body: "週末に向けて来場が増える見込みです。",
    });
    expect(run).toHaveBeenCalledTimes(1);
    expect(run).toHaveBeenCalledWith(
      "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
      { messages: expect.any(Array), max_tokens: 400 },
    );

    const second = await handleGetForecast(request(), env({ run }));
    expect(
      ((await second.json()) as { explanation: { body: string } }).explanation
        .body,
    ).toBe("週末に向けて来場が増える見込みです。");
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("calls Workers AI with the 70B explanation model", async () => {
    const run = vi.fn(async () => ({ response: "説明" }));

    await handleGetForecast(request(), env({ run }));

    expect(run).toHaveBeenCalledWith(
      "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
      expect.anything(),
    );
  });

  it("returns insufficient history without calling AI or caching an explanation when every target day is unpredicted", async () => {
    state.sales = state.sales.slice(0, 10);
    const run = vi.fn(async () => ({ response: "説明" }));
    const response = await handleGetForecast(request(), env({ run }));
    const body = (await response.json()) as {
      days: { expectedYen: number | null; lowYen: number | null; highYen: number | null }[];
      explanation: { body: string | null; unavailableReason?: string };
    };

    expect(body.days).toHaveLength(7);
    expect(body.days.every((day) => day.expectedYen === null && day.lowYen === null && day.highYen === null)).toBe(true);
    expect(body.explanation).toEqual({ modelId: "@cf/meta/llama-3.3-70b-instruct-fp8-fast", body: null, unavailableReason: "insufficient_history" });
    expect(run).not.toHaveBeenCalled();
    expect(state.cache).toEqual(new Map());
  });

  it("leaves only weekdays with at least three records predicted", async () => {
    state.sales = [
      ...["2026-12-02", "2026-12-09", "2026-12-16"].map((date, index) => ({ ...state.sales[index]!, date })),
      ...["2026-12-03", "2026-12-10"].map((date, index) => ({ ...state.sales[index]!, date })),
    ];
    const body = (await (await handleGetForecast(request(), env(undefined))).json()) as {
      days: { date: string; expectedYen: number | null }[];
    };

    expect(body.days.filter((day) => day.expectedYen !== null).map((day) => day.date)).toEqual(["2026-12-23"]);
    expect(body.days.filter((day) => day.expectedYen === null).map((day) => day.date)).toEqual([
      "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27", "2026-12-28", "2026-12-29",
    ]);
  });

  it("does not call the model once the Workers AI daily limit shared by all tenants is spent", async () => {
    const run = vi.fn(async () => ({ response: "説明" }));
    const response = await handleGetForecast(request(), env({ run } as unknown as Env["AI"], { workersAiDailyQuotaAvailable: false }));
    const body = (await response.json()) as { explanation: { body: string | null } };

    expect(run).not.toHaveBeenCalled();
    expect(body.explanation.body).toBe("本日の質問回数の上限に達しました。明日またお試しください");
  });

  it("returns the daily limit message when the shared Workers AI quota is spent", async () => {
    const run = vi.fn(async () => ({ response: "説明" }));
    const response = await handleGetForecast(request(), env({ run } as unknown as Env["AI"], { workersAiDailyQuotaAvailable: false }));
    const body = (await response.json()) as { explanation: { body: string | null } };

    expect(response.status).toBe(200);
    expect(body.explanation.body).toBe("本日の質問回数の上限に達しました。明日またお試しください");
  });

  it("does not cache an explanation body for a daily limit outcome", async () => {
    const run = vi.fn(async () => ({ response: "説明" }));

    await handleGetForecast(request(), env({ run } as unknown as Env["AI"], { workersAiDailyQuotaAvailable: false }));

    expect(state.cache.get("facility-a|2026-12-22")).toBeUndefined();
  });

  it("refuses an explanation prompt over 12,000 UTF-8 bytes without calling Workers AI", async () => {
    const run = vi.fn(async () => ({ response: "説明" }));
    state.facilities = [{ ...facility, name: "あ".repeat(4_000) }];
    const response = await handleGetForecast(request(), env({ run }));
    const body = (await response.json()) as { explanation: { body: string | null } };

    expect(run).not.toHaveBeenCalled();
    expect(body.explanation.body).toBeNull();
    expect(state.cache.get("facility-a|2026-12-22")).toBeUndefined();
  });

  it("does not cache a failed model explanation and reports why it is unavailable", async () => {
    const successfulRun = vi.fn(async () => ({ response: "説明" }));
    const successfulResponse = await handleGetForecast(request(), env({ run: successfulRun }));
    const successfulBody = (await successfulResponse.json()) as {
      days: { date: string; expectedYen: number; lowYen: number; highYen: number; weatherShiftYen: number | null }[];
    };
    state.cache = new Map();

    const run = vi.fn(async () => {
      throw new Error("model unavailable");
    });
    const response = await handleGetForecast(request(), env({ run }));
    const body = (await response.json()) as {
      days: { date: string; expectedYen: number; lowYen: number; highYen: number; weatherShiftYen: number | null }[];
      explanation: { modelId: string; body: string | null; unavailableReason?: string };
    };

    expect(response.status).toBe(200);
    expect(body.days).toEqual(successfulBody.days);
    expect(body.explanation).toEqual({
      modelId: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
      body: null,
      unavailableReason: "ai_unavailable",
    });
    expect(run).toHaveBeenCalledTimes(1);
    expect(state.cache.get("facility-a|2026-12-22")).toBeUndefined();
  });

  it.each(["", "   ", "\n\t"])("does not cache a %j model explanation and reports it as unavailable", async (responseText) => {
    const run = vi.fn(async () => ({ response: responseText }));

    const response = await handleGetForecast(request(), env({ run }));
    const body = (await response.json()) as {
      explanation: { modelId: string; body: string | null; unavailableReason?: string };
    };

    expect(response.status).toBe(200);
    expect(body.explanation).toEqual({
      modelId: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
      body: null,
      unavailableReason: "ai_unavailable",
    });
    expect(run).toHaveBeenCalledTimes(1);
    expect(state.usageLimits).toEqual([20]);
    expect(state.cache).toEqual(new Map());
  });

  it("stores a non-empty explanation after a later view has enough history", async () => {
    state.sales = [];
    const first = await handleGetForecast(request(), env(undefined));
    expect(((await first.json()) as { explanation: { body: string | null } }).explanation.body).toBeNull();
    expect(state.cache).toEqual(new Map());

    state.sales = fourWeeksOfSales();
    const run = vi.fn(async () => ({ response: "十分な履歴に基づく説明" }));
    await handleGetForecast(request(), env({ run }));

    expect(state.cache.get("facility-a|2026-12-22")).toEqual({
      modelId: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
      body: "十分な履歴に基づく説明",
    });
  });

  it("enforces the unchanged daily limit of 20 calls", async () => {
    const run = vi.fn(async () => ({ response: "説明" }));
    await handleGetForecast(request(), env({ run }));

    expect(state.usageLimits).toEqual([20]);
  });

  it("returns the three named forecast factors with typed effects for advance tickets", async () => {
    state.advanceTickets = [{
      id: "advance-1",
      facilityId: "facility-a",
      purchaseDate: "2026-12-01",
      usageDate: "2026-12-23",
      ticketType: "full_day",
      ticketCount: 2,
      amountYen: 8000,
      createdAtIso: "2026-12-01T00:00:00.000Z",
    }];

    const response = await handleGetForecast(request(), env());
    const body = (await response.json()) as {
      factors: { name: string; detail: string; effectPercent: number | null }[];
    };

    expect(body.factors).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: "前売り券販売", effectPercent: expect.any(Number) }),
      expect.objectContaining({ name: "天気予報", effectPercent: null }),
      expect.objectContaining({ name: "積雪", effectPercent: null }),
    ]));
    for (const name of ["前売り券販売", "天気予報", "積雪"]) {
      const factor = body.factors.find((entry) => entry.name === name);
      expect(factor?.detail).toEqual(expect.any(String));
      expect(factor).toHaveProperty("effectPercent");
    }

    state.advanceTickets = [];
    const withoutTickets = (await (await handleGetForecast(request(), env())).json()) as typeof body;
    expect(withoutTickets.factors.find((factor) => factor.name === "前売り券販売")?.effectPercent).toBeNull();
  });

  it("reports a numeric weather factor when JMA forecast and observation fixtures apply", async () => {
    const observation = jmaDailyNaganoFixture;
    vi.stubGlobal("fetch", vi.fn((input: RequestInfo | URL) => {
      return String(input).includes("forecast")
        ? Promise.resolve(Response.json(jmaForecastNaganoFixture))
        : Promise.resolve(new Response(observation, { status: 200 }));
    }));

    const body = (await (await handleGetForecast(request(), env())).json()) as {
      factors: { name: string; detail: string; effectPercent: number | null }[];
    };
    expect(body.factors.find((factor) => factor.name === "天気予報")?.effectPercent).toEqual(expect.any(Number));
  });

  it("reports the hand-calculated snow uplift from observed snow-depth days", async () => {
    state.sales = Array.from({ length: 21 }, (_, index) => {
      const date = `2026-12-${String(index + 1).padStart(2, "0")}`;
      return {
        id: `sale-${index + 1}`,
        facilityId: "facility-a",
        date,
        category: "lift_ticket" as const,
        salesYen: index + 1 >= 20 ? 2000 : 1000,
        visitorCount: null,
        createdAtIso: "2026-12-01T00:00:00.000Z",
      };
    });
    const observation = jmaDailyNaganoFixture;
    vi.stubGlobal("fetch", vi.fn((input: RequestInfo | URL) => {
      return String(input).includes("forecast")
        ? Promise.resolve(Response.json(jmaForecastNaganoFixture))
        : Promise.resolve(new Response(observation, { status: 200 }));
    }));

    const body = (await (await handleGetForecast(request(), env())).json()) as {
      factors: { name: string; effectPercent: number | null }[];
    };
    expect(body.factors.find((factor) => factor.name === "積雪")?.effectPercent).toBe(100);
  });

  it("reads the Hakuba station for a facility registered under the Hakuba area and keeps the forecast area", async () => {
    state.facilities = [{ ...facility, jmaAreaCode: "hakuba" }];
    const observation = jmaDailyHakubaFixture;
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      return String(input).includes("forecast")
        ? Promise.resolve(Response.json(jmaForecastNaganoFixture))
        : Promise.resolve(new Response(observation, { status: 200 }));
    });
    vi.stubGlobal("fetch", fetchMock);

    const response = await handleGetForecast(request(), env());
    expect(response.status).toBe(200);
    const urls = fetchMock.mock.calls.map(([input]) => String(input));
    expect(urls).toContain("https://www.jma.go.jp/bosai/forecast/data/forecast/200000.json");
    expect(urls).toContain("https://www.data.jma.go.jp/stats/etrn/view/daily_a1.php?prec_no=48&block_no=0396&year=2026&month=12&day=1&view=p1");
    expect(urls.some((url) => url.includes("block_no=47610"))).toBe(false);
  });

  it("keeps the statistical numbers and says why when the JMA forecast cannot be read", async () => {
    const response = await handleGetForecast(request(), env(undefined));
    const body = (await response.json()) as {
      weatherAdjustment: { applied: boolean; reason?: string };
      days: { weatherShiftYen: number | null }[];
      factors: { name: string; detail: string; effectPercent: number | null }[];
    };

    expect(body.weatherAdjustment).toEqual({
      applied: false,
      reason: "気象庁の予報を取得できなかったため補正していません",
      sampleDays: 0,
    });
    expect(body.days.every((day) => day.weatherShiftYen === null)).toBe(true);
    expect(body.factors.find((factor) => factor.name === "天気予報")).toEqual({
      name: "天気予報",
      detail: "気象庁の予報を取得できなかったため補正していません",
      effectPercent: null,
    });
  });

  it("says the observation is missing when the JMA forecast is read but observations are not", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("forecast"))
          return Promise.resolve(Response.json(jmaForecastNaganoFixture));
        return Promise.resolve(new Response(null, { status: 503 }));
      }),
    );
    const response = await handleGetForecast(request(), env(undefined));
    const body = (await response.json()) as {
      weatherAdjustment: { applied: boolean; reason?: string };
      days: { expectedYen: number; weatherShiftYen: number | null }[];
    };

    expect(body.weatherAdjustment).toEqual({
      applied: false,
      reason: "気象庁の観測データを取得できなかったため補正していません",
      sampleDays: 0,
    });
    expect(body.days[0]).toEqual({
      date: "2026-12-23",
      expectedYen: 1300,
      lowYen: 1300,
      highYen: 1300,
      weatherShiftYen: null,
    });
  });

  it("does not call the model when there is no statistical forecast to explain", async () => {
    state.sales = [];
    const run = vi.fn(async () => ({ response: "説明" }));
    const response = await handleGetForecast(request(), env({ run }));

    expect((await response.json()) as { explanation: { body: string | null; unavailableReason?: string } }).toMatchObject({
      explanation: { body: null, unavailableReason: "insufficient_history" },
    });
    expect(run).not.toHaveBeenCalled();
    expect(state.cache.get("facility-a|2026-12-22")).toBeUndefined();
  });

  it("rejects an unregistered facility", async () => {
    const response = await handleGetForecast(
      request("facility-unknown"),
      env(),
    );
    expect(response.status).toBe(403);
  });

  it("refuses a facility the staff user is not assigned to", async () => {
    state.role = {
      id: "staff",
      name: "担当",
      kind: "custom",
      facilityScope: "assigned",
      permissions: [{ area: "ai-sales-forecast", operation: "read" }],
    };
    state.assignedFacilityIds = ["facility-other"];
    const response = await handleGetForecast(request(), env());
    expect(response.status).toBe(403);
  });
});
