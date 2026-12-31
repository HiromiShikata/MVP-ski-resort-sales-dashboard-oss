import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { jmaDailyObservationUrl } from "../../domain/weather/facility-weather-area";
import { jmaForecastNaganoFixture } from "../../domain/weather/fixtures/jma-forecast-nagano";
import type { Env } from "../index";
import type { Role } from "../../domain/auth/permission";
import { handleGetWeather } from "./handler";

const auth = vi.hoisted(() => ({
  authenticated: true,
  role: {
    id: "super_admin",
    name: "SuperAdmin",
    kind: "super_admin",
    facilityScope: "all",
    permissions: [],
  } as Role,
  assignedFacilityIds: [] as string[],
}));
vi.mock("../../adapter/d1/D1UserFacilityAssignmentRepository", () => ({
  D1UserFacilityAssignmentRepository: class {
    async findAssignedFacilityIds() {
      return auth.assignedFacilityIds;
    }
  },
}));

vi.mock("../../adapter/d1/D1PermissionGrantRepository", () => ({
  D1PermissionGrantRepository: class {
    async findAll() {
      return [];
    }
  },
}));

vi.mock("../../adapter/d1/D1FacilityRepository", () => ({
  D1FacilityRepository: class {
    async findById(facilityId: string) {
      return facilityId === "facility-a"
        ? {
            id: facilityId,
            tenantId: "tenant-1",
            name: "施設A",
            facilityType: "ski_resort",
            jmaAreaCode: "200000",
            createdAtIso: "2026-12-01T00:00:00.000Z",
          }
        : null;
    }
  },
}));
vi.mock("../session/find-authenticated-user", () => ({
  findAuthenticatedUser: vi.fn(() =>
    auth.authenticated
      ? Promise.resolve({
          id: "user-1",
          loginId: "demo",
          displayName: "デモ",
          tenantId: "tenant-1",
          tenantName: "テナント",
          role: auth.role,
        })
      : Promise.resolve(null),
  ),
}));

const observationHtml = `<table id="tablefix1"><tr>${Array.from({ length: 21 }, (_, index) => `<td>${index === 0 ? "21" : index === 7 ? "4.3" : index === 8 ? "-2.4" : index === 18 ? "12" : index === 19 ? "晴" : "--"}</td>`).join("")}</tr></table>`;

function env(): Env {
  const DB = {
    prepare: () => ({
      bind: (facilityId: string) => ({
        first: async () =>
          facilityId === "facility-a" ? { tenant_id: "tenant-1" } : null,
      }),
    }),
  } as unknown as D1Database;
  return { DB, ASSETS: {} as Fetcher };
}

function request(query = "facilityId=facility-a&periodDays=7"): Request {
  return new Request(`https://example.test/api/weather?${query}`, {
    headers: { Cookie: "sid=session" },
  });
}

describe("handleGetWeather", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    auth.authenticated = true;
    auth.role = {
      id: "super_admin",
      name: "SuperAdmin",
      kind: "super_admin",
      facilityScope: "all",
      permissions: [],
    };
    auth.assignedFacilityIds = [];
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-22T00:00:00.000Z"));
  });

  it("returns 401 without a session", async () => {
    auth.authenticated = false;
    const response = await handleGetWeather(request(), env());
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      error: "unauthenticated",
      messages: ["ログインしてください"],
    });
  });

  it.each([
    {
      name: "unknown facility",
      query: "facilityId=facility-z&periodDays=7",
      message: "指定された施設の予報地域がありません",
    },
    {
      name: "missing period",
      query: "facilityId=facility-a",
      message: "periodDays は 7、30、90 のいずれかです",
    },
    {
      name: "invalid period",
      query: "facilityId=facility-a&periodDays=8",
      message: "periodDays は 7、30、90 のいずれかです",
    },
  ])("returns 400 for $name", async ({ name, query, message }) => {
    const response = await handleGetWeather(request(query), env());
    expect(response.status).toBe(name === "unknown facility" ? 403 : 400);
    expect(await response.json()).toEqual(
      name === "unknown facility"
        ? { error: "forbidden", messages: ["この操作を行う権限がありません"] }
        : { error: "invalid_request", messages: [message] },
    );
  });

  it.each(["7", "30", "90"])(
    "accepts periodDays=%s when the forecast is unavailable",
    async (periodDays) => {
      vi.stubGlobal(
        "fetch",
        vi.fn(() => Promise.resolve(new Response(null, { status: 503 }))),
      );
      const response = await handleGetWeather(
        request(`facilityId=facility-a&periodDays=${periodDays}`),
        env(),
      );
      expect(response.status).toBe(502);
      expect(await response.json()).toEqual({
        error: "upstream_unavailable",
        messages: ["気象庁の予報を取得できませんでした"],
      });
    },
  );

  it("logs and shows no observed value when a monthly observation cannot be read", async () => {
    const forecastUrl =
      "https://www.jma.go.jp/bosai/forecast/data/forecast/200000.json";
    const observationUrl = jmaDailyObservationUrl(
      { precNo: "48", blockNo: "47610", name: "長野", pageKind: "local" },
      2026,
      12,
    );
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url === forecastUrl)
          return Promise.resolve(Response.json(jmaForecastNaganoFixture));
        if (url === observationUrl)
          return Promise.resolve({
            ok: true,
            status: 200,
            text: () => Promise.reject(new Error("broken table")),
          } as unknown as Response);
        return Promise.resolve(new Response(null, { status: 404 }));
      }),
    );

    const response = await handleGetWeather(request(), env());
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      days: Array<{ date: string; kind: string; weather: string | null }>;
    };
    expect(body.days.find((day) => day.date === "2026-12-21")).toMatchObject({
      kind: "observed",
      weather: null,
    });
    expect(consoleError).toHaveBeenCalledWith(
      "JMA daily observation parse failed",
      { monthKey: "2026-12", message: "broken table" },
    );
  });

  it("combines observed past days with forecast today and keeps snow null for forecasts", async () => {
    const forecastUrl =
      "https://www.jma.go.jp/bosai/forecast/data/forecast/200000.json";
    const observationUrl = jmaDailyObservationUrl(
      { precNo: "48", blockNo: "47610", name: "長野", pageKind: "local" },
      2026,
      12,
    );
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url === forecastUrl)
        return Promise.resolve(Response.json(jmaForecastNaganoFixture));
      if (url === observationUrl)
        return Promise.resolve(new Response(observationHtml));
      return Promise.resolve(new Response(null, { status: 404 }));
    });
    vi.stubGlobal("fetch", fetchMock);

    const response = await handleGetWeather(request(), env());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      source: "気象庁",
      areaName: "長野県",
      observationStationName: "長野",
      observationStationPublishesWeather: true,
      forecastAreaName: "長野県",
      today: "2026-12-22",
      days: [
        {
          date: "2026-12-16",
          kind: "observed",
          weather: null,
          temperatureMaxCelsius: null,
          temperatureMinCelsius: null,
          snowDepthCentimeters: null,
        },
        {
          date: "2026-12-17",
          kind: "observed",
          weather: null,
          temperatureMaxCelsius: null,
          temperatureMinCelsius: null,
          snowDepthCentimeters: null,
        },
        {
          date: "2026-12-18",
          kind: "observed",
          weather: null,
          temperatureMaxCelsius: null,
          temperatureMinCelsius: null,
          snowDepthCentimeters: null,
        },
        {
          date: "2026-12-19",
          kind: "observed",
          weather: null,
          temperatureMaxCelsius: null,
          temperatureMinCelsius: null,
          snowDepthCentimeters: null,
        },
        {
          date: "2026-12-20",
          kind: "observed",
          weather: null,
          temperatureMaxCelsius: null,
          temperatureMinCelsius: null,
          snowDepthCentimeters: null,
        },
        {
          date: "2026-12-21",
          kind: "observed",
          weather: "晴",
          temperatureMaxCelsius: 4.3,
          temperatureMinCelsius: -2.4,
          snowDepthCentimeters: 12,
        },
        {
          date: "2026-12-22",
          kind: "forecast",
          weather: "曇時々晴",
          temperatureMaxCelsius: 7,
          temperatureMinCelsius: -2,
          snowDepthCentimeters: null,
        },
      ],
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("returns 200 with null observed values when an observation month fails", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const fetchMock = vi.fn((input: RequestInfo | URL) =>
      String(input).includes("forecast/200000")
        ? Promise.resolve(Response.json(jmaForecastNaganoFixture))
        : Promise.resolve(new Response(null, { status: 503 })),
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await handleGetWeather(request(), env());
    expect(response.status).toBe(200);
    const body = (await response.json()) as { days: unknown[] };
    expect(body.days).toEqual([
      {
        date: "2026-12-16",
        kind: "observed",
        weather: null,
        temperatureMaxCelsius: null,
        temperatureMinCelsius: null,
        snowDepthCentimeters: null,
      },
      {
        date: "2026-12-17",
        kind: "observed",
        weather: null,
        temperatureMaxCelsius: null,
        temperatureMinCelsius: null,
        snowDepthCentimeters: null,
      },
      {
        date: "2026-12-18",
        kind: "observed",
        weather: null,
        temperatureMaxCelsius: null,
        temperatureMinCelsius: null,
        snowDepthCentimeters: null,
      },
      {
        date: "2026-12-19",
        kind: "observed",
        weather: null,
        temperatureMaxCelsius: null,
        temperatureMinCelsius: null,
        snowDepthCentimeters: null,
      },
      {
        date: "2026-12-20",
        kind: "observed",
        weather: null,
        temperatureMaxCelsius: null,
        temperatureMinCelsius: null,
        snowDepthCentimeters: null,
      },
      {
        date: "2026-12-21",
        kind: "observed",
        weather: null,
        temperatureMaxCelsius: null,
        temperatureMinCelsius: null,
        snowDepthCentimeters: null,
      },
      {
        date: "2026-12-22",
        kind: "forecast",
        weather: "曇時々晴",
        temperatureMaxCelsius: 7,
        temperatureMinCelsius: -2,
        snowDepthCentimeters: null,
      },
    ]);
    expect(consoleError).toHaveBeenCalled();
  });
});

describe("handleGetWeather facility lookup", () => {
  beforeEach(() => {
    auth.role = {
      id: "super_admin",
      name: "SuperAdmin",
      kind: "super_admin",
      facilityScope: "all",
      permissions: [],
    };
    auth.assignedFacilityIds = [];
  });

  it("refuses a staff user who is not assigned to the facility, before any upstream request", async () => {
    auth.role = {
      id: "staff",
      name: "担当",
      kind: "custom",
      facilityScope: "assigned",
      permissions: [{ area: "daily-sales-weather", operation: "read" }],
    };
    auth.assignedFacilityIds = ["facility-other"];
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const response = await handleGetWeather(
      new Request(
        "https://example.test/api/weather?facilityId=facility-a&periodDays=7",
      ),
      env(),
    );
    expect(response.status).toBe(403);
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("returns 400 when the facility is not registered", async () => {
    const response = await handleGetWeather(
      request("facilityId=facility-z&periodDays=7"),
      env(),
    );

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({
      error: "forbidden",
      messages: ["この操作を行う権限がありません"],
    });
  });
});
