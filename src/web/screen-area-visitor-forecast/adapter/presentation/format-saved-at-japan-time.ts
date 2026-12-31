const japanOffsetMilliseconds = 9 * 60 * 60 * 1000;

export function formatSavedAtJapanTime(savedAtIso: string): string {
  const shifted = new Date(Date.parse(savedAtIso) + japanOffsetMilliseconds);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth() + 1;
  const day = shifted.getUTCDate();
  const hour = String(shifted.getUTCHours()).padStart(2, "0");
  const minute = String(shifted.getUTCMinutes()).padStart(2, "0");
  return `${year}年${month}月${day}日 ${hour}:${minute}`;
}
