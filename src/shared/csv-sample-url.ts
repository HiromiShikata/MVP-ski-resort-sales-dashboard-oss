export function createCsvSampleUrl(header: string): string {
  return `data:text/csv;charset=utf-8,${encodeURIComponent(`\uFEFF${header}\n`)}`;
}
