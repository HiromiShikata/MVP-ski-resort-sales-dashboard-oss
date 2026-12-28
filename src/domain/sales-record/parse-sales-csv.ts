import { salesCategories, salesCategoryLabels, type SalesCategory } from "./sales-record";

export const salesCsvHeader = "date,facility,category,sales_yen,visitors";

export type SalesCsvRow = {
  lineNumber: number;
  date: string;
  facilityId: string;
  category: SalesCategory | string;
  salesYen: number | string;
  visitorCount: number | null | string;
};

export type SalesCsvParseResult = { kind: "parsed"; rows: SalesCsvRow[] } | { kind: "invalid"; errors: string[] };

const expectedColumns = salesCsvHeader.split(",");

export function parseSalesCsv(text: string): SalesCsvParseResult {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r\n|\n|\r/)
    .map((line, index) => ({ line, lineNumber: index + 1 }))
    .filter(({ line }) => line.trim() !== "");
  if (lines.length === 0) return { kind: "invalid", errors: ["CSVファイルが空です"] };
  const header = splitCsvLine(lines[0].line).map((cell) => cell.trim().toLowerCase());
  if (header.length !== expectedColumns.length || header.some((cell, index) => cell !== expectedColumns[index])) {
    return { kind: "invalid", errors: [`1行目の見出しは「${salesCsvHeader}」にしてください`] };
  }
  if (lines.length === 1) return { kind: "invalid", errors: ["CSVファイルにデータ行がありません"] };
  const errors: string[] = [];
  const rows: SalesCsvRow[] = [];
  for (const { line, lineNumber } of lines.slice(1)) {
    const cells = splitCsvLine(line).map((cell) => cell.trim());
    if (cells.length !== expectedColumns.length) {
      errors.push(`${lineNumber}行目: 列の数が${expectedColumns.length}ではありません（${cells.length}列）`);
      continue;
    }
    const [date, facility, category, salesYen, visitors] = cells;
    rows.push({
      lineNumber,
      date: date.replace(/\//g, "-"),
      facilityId: facility,
      category: normalizeCategory(category),
      salesYen: toIntegerOrRaw(salesYen),
      visitorCount: visitors === "" ? null : toIntegerOrRaw(visitors),
    });
  }
  if (errors.length > 0) return { kind: "invalid", errors };
  return { kind: "parsed", rows };
}

function normalizeCategory(value: string): string {
  if ((salesCategories as readonly string[]).includes(value)) return value;
  const matched = salesCategories.find((category) => salesCategoryLabels[category] === value);
  return matched ?? value;
}

function toIntegerOrRaw(value: string): number | string {
  const normalized = value.replace(/[,，]/g, "");
  return /^\d+$/.test(normalized) ? Number(normalized) : value;
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (quoted) {
      if (char === '"' && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        current += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      cells.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current);
  return cells;
}
