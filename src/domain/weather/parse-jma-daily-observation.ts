export type ObservedWeatherDay = {
  date: string;
  weather: string | null;
  temperatureMaxCelsius: number | null;
  temperatureMinCelsius: number | null;
  snowDepthCentimeters: number | null;
};

export type JmaDailyPageKind = "amedas" | "local";

const localColumnCount = 21;
const amedasColumnCount = 18;

export function parseJmaDailyObservation(html: string, year: number, month: number, pageKind: JmaDailyPageKind): ObservedWeatherDay[] {
  const tableMatch = html.match(/<table\b[^>]*\bid\s*=\s*["']tablefix1["'][^>]*>([\s\S]*?)<\/table>/i);
  if (!tableMatch) throw new Error("気象庁の観測データに表がありません");
  const expectedColumns = pageKind === "amedas" ? amedasColumnCount : localColumnCount;
  const rows = tableMatch[1].match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi) ?? [];
  return rows.flatMap((row) => {
    const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((match) => stripTags(match[1]));
    const day = cells[0]?.trim() ?? "";
    if (!/^\d+$/.test(day)) return [];
    if (cells.length !== expectedColumns) throw new Error("気象庁の観測データの列数が想定と異なります");
    const date = `${year}-${String(month).padStart(2, "0")}-${day.padStart(2, "0")}`;
    if (pageKind === "amedas") {
      return [{
        date,
        weather: null,
        temperatureMaxCelsius: nullableNumber(cells[5] ?? null),
        temperatureMinCelsius: nullableNumber(cells[6] ?? null),
        snowDepthCentimeters: nullableNumber(cells[17] ?? null),
      }];
    }
    return [{
      date,
      weather: nullableText(cells[19] ?? null),
      temperatureMaxCelsius: nullableNumber(cells[7] ?? null),
      temperatureMinCelsius: nullableNumber(cells[8] ?? null),
      snowDepthCentimeters: nullableNumber(cells[18] ?? null),
    }];
  });
}

function stripTags(value: string): string {
  return value.replace(/<br\s*\/?>(?=.)/gi, " ").replace(/<[^>]*>/g, "").replace(/&nbsp;/gi, " ").trim();
}

function nullableText(value: string | null): string | null {
  const text = value?.trim() ?? "";
  return text === "" || text === "--" ? null : text;
}

function nullableNumber(value: string | null): number | null {
  const text = value?.trim() ?? "";
  if (text === "" || text === "--") return null;
  return Number(text);
}
