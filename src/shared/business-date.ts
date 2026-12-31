const JAPAN_TIME_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function japaneseBusinessDate(now: Date, calendarDayOffset = 0): string {
  return new Date(now.getTime() + JAPAN_TIME_OFFSET_MS + calendarDayOffset * DAY_MS).toISOString().slice(0, 10);
}

export function japaneseDateOfInstant(instantIso: string): string {
  return instantIso === "" ? "" : japaneseBusinessDate(new Date(instantIso));
}
