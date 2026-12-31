import { jmaWeatherTextByCode } from "./jma-weather-code";

export type WeatherDay = {
  date: string;
  weather: string;
  temperatureMaxCelsius: number | null;
  temperatureMinCelsius: number | null;
};

type DayDraft = {
  shortTermWeather: string | null;
  weeklyWeatherCode: string | null;
  shortTermMax: number | null;
  shortTermMin: number | null;
  shortTermMinUnavailable: boolean;
  weeklyMax: number | null;
  weeklyMin: number | null;
};

type TimeSeries = { timeDefines: string[]; areas: Record<string, unknown>[] };

export function parseJmaForecast(json: unknown): WeatherDay[] {
  if (!Array.isArray(json) || json.length === 0) throw new Error("気象庁の予報データの形式が想定と異なります");
  const drafts = new Map<string, DayDraft>();
  const draftFor = (date: string): DayDraft => {
    const existing = drafts.get(date);
    if (existing) return existing;
    const created: DayDraft = {
      shortTermWeather: null,
      weeklyWeatherCode: null,
      shortTermMax: null,
      shortTermMin: null,
      shortTermMinUnavailable: false,
      weeklyMax: null,
      weeklyMin: null,
    };
    drafts.set(date, created);
    return created;
  };

  const shortTerm = readTimeSeriesList(json[0]);
  const reportDatetime = readStringProperty(json[0], "reportDatetime");
  const shortTermWeather = shortTerm.find((series) => hasArray(series.areas[0], "weathers"));
  if (shortTermWeather) {
    const weathers = readStringArray(shortTermWeather.areas[0], "weathers");
    shortTermWeather.timeDefines.forEach((time, index) => {
      const text = weathers[index];
      if (text) draftFor(dateOf(time)).shortTermWeather = normalizeSpaces(text);
    });
  }
  const shortTermTemps = shortTerm.find((series) => hasArray(series.areas[0], "temps"));
  if (shortTermTemps) {
    const temps = readStringArray(shortTermTemps.areas[0], "temps");
    shortTermTemps.timeDefines.forEach((time, index) => {
      const value = toNumber(temps[index] ?? null);
      if (value === null) return;
      const draft = draftFor(dateOf(time));
      if (time.slice(11, 13) === "00") {
        if (reportDatetime !== null && Date.parse(time) < Date.parse(reportDatetime)) {
          draft.shortTermMinUnavailable = true;
          return;
        }
        if (draft.shortTermMin === null) draft.shortTermMin = value;
      } else if (draft.shortTermMax === null) {
        draft.shortTermMax = value;
      }
    });
  }

  const weekly = json.length > 1 ? readTimeSeriesList(json[1]) : [];
  const weeklyWeather = weekly.find((series) => hasArray(series.areas[0], "weatherCodes"));
  if (weeklyWeather) {
    const codes = readStringArray(weeklyWeather.areas[0], "weatherCodes");
    weeklyWeather.timeDefines.forEach((time, index) => {
      const code = codes[index];
      if (code) draftFor(dateOf(time)).weeklyWeatherCode = code;
    });
  }
  const weeklyTemps = weekly.find((series) => hasArray(series.areas[0], "tempsMax"));
  if (weeklyTemps) {
    const maxValues = readStringArray(weeklyTemps.areas[0], "tempsMax");
    const minValues = readStringArray(weeklyTemps.areas[0], "tempsMin");
    weeklyTemps.timeDefines.forEach((time, index) => {
      const draft = draftFor(dateOf(time));
      draft.weeklyMax = toNumber(maxValues[index] ?? null);
      draft.weeklyMin = toNumber(minValues[index] ?? null);
    });
  }

  return [...drafts.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, draft]) => ({
      date,
      weather: draft.shortTermWeather ?? weatherTextOf(draft.weeklyWeatherCode),
      temperatureMaxCelsius: draft.shortTermMax ?? draft.weeklyMax,
      temperatureMinCelsius: draft.shortTermMin ?? (draft.shortTermMinUnavailable ? null : draft.weeklyMin),
    }));
}

function weatherTextOf(code: string | null): string {
  if (code === null) return "不明";
  return jmaWeatherTextByCode[code] ?? "不明";
}

function readTimeSeriesList(forecast: unknown): TimeSeries[] {
  if (typeof forecast !== "object" || forecast === null) return [];
  const list = (forecast as Record<string, unknown>).timeSeries;
  if (!Array.isArray(list)) return [];
  return list.flatMap((entry): TimeSeries[] => {
    if (typeof entry !== "object" || entry === null) return [];
    const { timeDefines, areas } = entry as Record<string, unknown>;
    if (!Array.isArray(timeDefines) || !Array.isArray(areas) || areas.length === 0) return [];
    return [
      {
        timeDefines: timeDefines.filter((time): time is string => typeof time === "string"),
        areas: areas.filter((area): area is Record<string, unknown> => typeof area === "object" && area !== null),
      },
    ];
  });
}

function hasArray(area: Record<string, unknown> | null, field: string): boolean {
  return area !== null && Array.isArray(area[field]);
}

function readStringProperty(value: unknown, property: string): string | null {
  if (typeof value !== "object" || value === null) return null;
  const propertyValue = (value as Record<string, unknown>)[property];
  return typeof propertyValue === "string" ? propertyValue : null;
}

function readStringArray(area: Record<string, unknown> | null, field: string): string[] {
  const value = area?.[field];
  if (!Array.isArray(value)) return [];
  return value.map((item) => (typeof item === "string" ? item : ""));
}

function toNumber(value: string | null): number | null {
  if (value === null || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function dateOf(time: string): string {
  return time.slice(0, 10);
}

function normalizeSpaces(text: string): string {
  return text.replace(/\u3000/g, " ").trim();
}
