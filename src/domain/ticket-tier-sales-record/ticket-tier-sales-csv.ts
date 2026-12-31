import type {
  TicketTierSalesRecord,
  TicketType,
} from "./ticket-tier-sales-record";
import {
  ticketTierSalesLengthErrors,
  ticketTierSalesLimits,
  ticketTierSalesLimitMessages,
} from "./ticket-tier-sales-limits";
type Input = Omit<TicketTierSalesRecord, "id" | "createdAt">;
const headers = [
  "券の種類",
  "シーズン",
  "段階",
  "販売日",
  "価格",
  "特典",
  "販売枚数",
  "販売数の上限",
];
function parseLine(line: string): string[] {
  const result: string[] = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        value += '"';
        index += 1;
      } else quoted = !quoted;
    } else if (char === "," && !quoted) {
      result.push(value);
      value = "";
    } else value += char;
  }
  result.push(value);
  return result;
}
function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}
function integer(value: string, minimum: number): number | null {
  if (!/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= minimum ? parsed : null;
}
export function parseTicketTierSalesCsv(
  csv: string,
  facilityId: string,
):
  | { ok: true; records: Input[] }
  | { ok: false; errors: { line: number; reason: string }[] } {
  const lines = csv.split(/\r?\n/);
  const header = parseLine(lines[0] ?? "");
  const errors: { line: number; reason: string }[] = [];
  const dataRowCount = lines.length - 1 - (lines.at(-1) === "" ? 1 : 0);
  if (dataRowCount > ticketTierSalesLimits.csvDataRows)
    return {
      ok: false,
      errors: [{ line: ticketTierSalesLimits.csvDataRows + 2, reason: ticketTierSalesLimitMessages.csvDataRows }],
    };
  if (
    header.length !== headers.length ||
    new Set(header).size !== header.length ||
    headers.some((item) => !header.includes(item))
  )
    return {
      ok: false,
      errors: [
        { line: 1, reason: "ヘッダーは指定された8列だけを含めてください" },
      ],
    };
  const position = Object.fromEntries(
    headers.map((item) => [item, header.indexOf(item)]),
  );
  const records: Input[] = [];
  const tierConsistency = new Map<string, { price: number; perks: string }>();
  const seasonConsistency = new Map<string, number | null>();
  const keys = new Set<string>();
  lines.slice(1).forEach((line, lineIndex) => {
    if (line === "" && lineIndex === lines.length - 2) return;
    const values = parseLine(line);
    const get = (name: string) => (values[position[name]] ?? "").trim();
    const typeText = get("券の種類");
    const ticketType: TicketType | null =
      typeText === "シーズン券"
        ? "season_pass"
        : typeText === "前売り券"
          ? "advance_ticket"
          : null;
    const season = get("シーズン");
    const year = Number(season.slice(0, 4));
    const seasonValid =
      /^\d{4}-\d{2}$/.test(season) &&
      Number.isInteger(year) &&
      season.slice(5) === String((year + 1) % 100).padStart(2, "0");
    const tierName = get("段階");
    const saleDate = get("販売日");
    const price = integer(get("価格"), 1);
    const count = integer(get("販売枚数"), 0);
    const limitText = get("販売数の上限");
    const limit = limitText === "" ? null : integer(limitText, 0);
    const rowErrors: string[] = [];
    rowErrors.push(...ticketTierSalesLengthErrors({ season, tierName, saleDate, perks: get("特典") }));
    if (ticketType === null) rowErrors.push("券の種類が不正です");
    if (!seasonValid) rowErrors.push("シーズンが不正です");
    if (!tierName) rowErrors.push("段階が空です");
    if (!validDate(saleDate)) rowErrors.push("販売日が不正です");
    if (price === null) rowErrors.push("価格が不正です");
    if (count === null) rowErrors.push("販売枚数が不正です");
    if (limitText !== "" && limit === null)
      rowErrors.push("販売数の上限が不正です");
    if (rowErrors.length) {
      rowErrors.forEach((reason) =>
        errors.push({ line: lineIndex + 2, reason }),
      );
      return;
    }
    const input = {
      facilityId,
      ticketType: ticketType as TicketType,
      season,
      tierName,
      saleDate,
      priceYen: price as number,
      perks: get("特典"),
      ticketCount: count as number,
      quantityLimit: limit,
    };
    const tierKey = `${input.ticketType}|${season}|${tierName}`;
    const seasonKey = `${input.ticketType}|${season}`;
    if (keys.has(`${tierKey}|${saleDate}`))
      errors.push({
        line: lineIndex + 2,
        reason: "同じ段階と販売日が重複しています",
      });
    const tier = tierConsistency.get(tierKey);
    if (tier && (tier.price !== input.priceYen || tier.perks !== input.perks))
      errors.push({
        line: lineIndex + 2,
        reason: "段階の価格または特典が一致しません",
      });
    else
      tierConsistency.set(tierKey, {
        price: input.priceYen,
        perks: input.perks,
      });
    const existingLimit = seasonConsistency.get(seasonKey);
    if (existingLimit !== undefined && existingLimit !== input.quantityLimit)
      errors.push({
        line: lineIndex + 2,
        reason: "シーズンの販売数の上限が一致しません",
      });
    else seasonConsistency.set(seasonKey, input.quantityLimit);
    keys.add(`${tierKey}|${saleDate}`);
    records.push(input);
  });
  return errors.length ? { ok: false, errors } : { ok: true, records };
}
