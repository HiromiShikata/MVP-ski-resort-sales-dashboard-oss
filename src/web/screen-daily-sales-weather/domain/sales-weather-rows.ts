export type WeatherDay = {
  date: string;
  kind: "observed" | "forecast";
  weather: string | null;
  temperatureMaxCelsius: number | null;
  temperatureMinCelsius: number | null;
  snowDepthCentimeters: number | null;
};

export type SalesWeatherRow = {
  key: string;
  label: string;
  startDate: string;
  endDate: string;
  salesTenThousandYen: number | null;
  weather: string | null;
  temperatureMaxCelsius: number | null;
  temperatureMinCelsius: number | null;
  snowDepthCentimeters: number | null;
};

export type SalesSummary = {
  totalTenThousandYen: number | null;
  dailyAverageTenThousandYen: number | null;
  bestRow: SalesWeatherRow | null;
};

const millisecondsPerDay = 86400000;

function parseIsoDate(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  return Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1);
}

function formatIsoDate(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

export function formatMonthDay(date: string): string {
  const time = new Date(parseIsoDate(date));
  return `${time.getUTCMonth() + 1}/${time.getUTCDate()}`;
}

export function formatWeekday(date: string): string {
  return `${"日月火水木金土"[new Date(parseIsoDate(date)).getUTCDay()]}曜`;
}

export function listDatesEndingAt(
  endDate: string,
  periodDays: number,
): string[] {
  const dayCount = Math.max(0, Math.floor(periodDays));
  const endTime = parseIsoDate(endDate);
  return Array.from({ length: dayCount }, (_, index) =>
    formatIsoDate(endTime - (dayCount - 1 - index) * millisecondsPerDay),
  );
}

function isWeatherDay(value: unknown): value is WeatherDay {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  const isNullableNumber = (field: unknown) =>
    field === null || typeof field === "number";
  return (
    typeof candidate.date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(candidate.date) &&
    (candidate.kind === "observed" || candidate.kind === "forecast") &&
    (candidate.weather === null || typeof candidate.weather === "string") &&
    isNullableNumber(candidate.temperatureMaxCelsius) &&
    isNullableNumber(candidate.temperatureMinCelsius) &&
    isNullableNumber(candidate.snowDepthCentimeters)
  );
}

export type WeatherResponse = {
  today: string;
  areaName?: string;
  observationStationName?: string;
  observationStationPublishesWeather?: boolean;
  forecastAreaName?: string;
  days: WeatherDay[];
};

export function parseWeatherResponse(body: unknown): WeatherResponse | null {
  if (typeof body !== "object" || body === null) return null;
  const today = (body as Record<string, unknown>).today;
  const areaName = (body as Record<string, unknown>).areaName;
  const observationStationName = (body as Record<string, unknown>).observationStationName;
  const observationStationPublishesWeather = (body as Record<string, unknown>).observationStationPublishesWeather;
  const forecastAreaName = (body as Record<string, unknown>).forecastAreaName;
  const days = (body as Record<string, unknown>).days;
  if (
    typeof today !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(today) ||
    (areaName !== undefined && typeof areaName !== "string") ||
    (observationStationName !== undefined && typeof observationStationName !== "string") ||
    (observationStationPublishesWeather !== undefined && typeof observationStationPublishesWeather !== "boolean") ||
    (forecastAreaName !== undefined && typeof forecastAreaName !== "string") ||
    !Array.isArray(days) ||
    days.length === 0 ||
    !days.every(isWeatherDay)
  )
    return null;
  return {
    today,
    ...(typeof areaName === "string" ? { areaName } : {}),
    ...(typeof observationStationName === "string" ? { observationStationName } : {}),
    ...(typeof observationStationPublishesWeather === "boolean" ? { observationStationPublishesWeather } : {}),
    ...(typeof forecastAreaName === "string" ? { forecastAreaName } : {}),
    days: [...days].sort((first, second) =>
      first.date.localeCompare(second.date),
    ),
  };
}

export function buildDailyRows({
  facilityId,
  periodDays,
  endDate,
  weatherDays,
  registeredSales,
}: {
  facilityId: string;
  periodDays: number;
  endDate: string;
  weatherDays: readonly WeatherDay[] | null;
  registeredSales?: readonly {
    date: string;
    facilityId: string;
    salesYen: number;
  }[];
}): SalesWeatherRow[] {
  const dates = listDatesEndingAt(endDate, periodDays);
  const salesByDate = new Map<string, number>();
  for (const record of registeredSales ?? []) {
    if (record.facilityId === facilityId)
      salesByDate.set(
        record.date,
        (salesByDate.get(record.date) ?? 0) + record.salesYen,
      );
  }
  const weatherByDate = new Map(
    (weatherDays ?? []).map((day) => [day.date, day]),
  );
  return dates.map((date) => {
    const weather = weatherByDate.get(date);
    return {
      key: date,
      label: formatMonthDay(date),
      startDate: date,
      endDate: date,
      salesTenThousandYen: salesByDate.has(date)
        ? Math.round((salesByDate.get(date) ?? 0) / 1000) / 10
        : null,
      weather: weather?.weather ?? null,
      temperatureMaxCelsius: weather?.temperatureMaxCelsius ?? null,
      temperatureMinCelsius: weather?.temperatureMinCelsius ?? null,
      snowDepthCentimeters: weather?.snowDepthCentimeters ?? null,
    };
  });
}

export type WeatherStatus = "loading" | "loaded" | "failed" | "unselected";

export function weatherSourceLabel(
  dailyRows: readonly SalesWeatherRow[],
  status: WeatherStatus,
  observationStationName: string | null,
  publishesWeather = true,
  forecastAreaName: string | null = null,
): string {
  if (status === "unselected") return "施設を選択してください";
  if (status === "loading") return "天気を取得中";
  if (status === "failed") return "天気：取得できませんでした";
  if (dailyRows.every((row) => row.weather !== null))
    return observationStationName === null
      ? "天気：気象庁（過去は観測値、今日は予報）"
      : `天気：気象庁 ${observationStationName}（過去は観測値、今日は予報）`;
  if (dailyRows.every((row) => row.weather === null) && !publishesWeather)
    return observationStationName === null
      ? "天気：この観測所は天気を発表していません（気温と積雪のみ）"
      : `天気：気象庁 ${observationStationName} は天気を発表していません（気温と積雪のみ）`;
  if (dailyRows.every((row) => row.weather === null))
    return "天気：取得できませんでした";
  if (!publishesWeather)
    return `過去の日は気象庁の${observationStationName === null ? "" : `${observationStationName}の`}観測値（気温と積雪）、今日以降は${forecastAreaName ?? "予報区"}の予報です`;
  return observationStationName === null
    ? "天気：気象庁（一部の日は取得できませんでした）"
    : `天気：気象庁 ${observationStationName}（一部の日は取得できませんでした）`;
}

export function leadingWeatherTerm(weather: string): string {
  const normalized = weather.trim().toLowerCase();
  if (/^(雪|みぞれ|snow|sleet)/.test(normalized)) return "雪";
  if (/^(雨|霧雨|にわか雨|雷雨|rain|drizzle|shower|thunder)/.test(normalized)) return "雨";
  if (/^(曇|薄曇|くもり|霧|cloud|overcast|fog)/.test(normalized)) return "曇";
  if (/^(晴|clear|sun|fine)/.test(normalized)) return "晴";
  return weather.trim();
}

function mostFrequentLeadingWeather(rows: readonly SalesWeatherRow[]): string | null {
  const counts = new Map<string, number>();
  for (const row of rows)
    if (row.weather !== null)
      counts.set(
        leadingWeatherTerm(row.weather),
        (counts.get(leadingWeatherTerm(row.weather)) ?? 0) + 1,
      );
  let bestWeather: string | null = null;
  let bestCount = 0;
  for (const [weather, count] of counts) {
    if (count > bestCount) {
      bestWeather = weather;
      bestCount = count;
    }
  }
  return bestWeather;
}

function pickExtreme(
  values: readonly (number | null)[],
  choose: (...numbers: number[]) => number,
): number | null {
  const numbers = values.filter((value): value is number => value !== null);
  return numbers.length === 0 ? null : choose(...numbers);
}

export function formatSnowDepth(value: number | null): string {
  return value === null ? "—" : `${value}cm`;
}

export function aggregateWeeklyRows(
  dailyRows: readonly SalesWeatherRow[],
): SalesWeatherRow[] {
  const weeks: SalesWeatherRow[] = [];
  for (let start = 0; start < dailyRows.length; start += 7) {
    const weekRows = dailyRows.slice(start, start + 7);
    const first = weekRows[0];
    const last = weekRows[weekRows.length - 1];
    if (!first || !last) continue;
    weeks.push({
      key: `${first.startDate}_${last.endDate}`,
      label: `${formatMonthDay(first.startDate)}〜${formatMonthDay(last.endDate)}`,
      startDate: first.startDate,
      endDate: last.endDate,
      salesTenThousandYen: weekRows.every(
        (row) => row.salesTenThousandYen === null,
      )
        ? null
        : weekRows.reduce(
            (sum, row) => sum + (row.salesTenThousandYen ?? 0),
            0,
          ),
      weather: mostFrequentLeadingWeather(weekRows),
      temperatureMaxCelsius: pickExtreme(
        weekRows.map((row) => row.temperatureMaxCelsius),
        Math.max,
      ),
      temperatureMinCelsius: pickExtreme(
        weekRows.map((row) => row.temperatureMinCelsius),
        Math.min,
      ),
      snowDepthCentimeters: last.snowDepthCentimeters,
    });
  }
  return weeks;
}

export function summarizeSales(
  dailyRows: readonly SalesWeatherRow[],
): SalesSummary {
  const totalTenThousandYen =
    dailyRows.length === 0
      ? 0
      : dailyRows.every((row) => row.salesTenThousandYen === null)
        ? null
        : dailyRows.reduce(
            (sum, row) => sum + (row.salesTenThousandYen ?? 0),
            0,
          );
  const bestRow = dailyRows.reduce<SalesWeatherRow | null>(
    (best, row) =>
      row.salesTenThousandYen !== null &&
      (best === null ||
        (best.salesTenThousandYen ?? 0) < row.salesTenThousandYen)
        ? row
        : best,
    null,
  );
  return {
    totalTenThousandYen,
    dailyAverageTenThousandYen:
      dailyRows.length === 0
        ? 0
        : totalTenThousandYen === null
          ? null
          : Math.round((totalTenThousandYen / dailyRows.length) * 10) / 10,
    bestRow,
  };
}
