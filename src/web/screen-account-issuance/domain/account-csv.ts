export type AccountCsvRow = { loginId: string; displayName: string; roleName: string; facilityNames: string[] };
export const accountCsvHeader = "loginId,displayName,roleName,facilityNames";
export function parseAccountCsv(text: string): { rows: AccountCsvRow[]; errors: string[] } {
  const lines = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split("\n").filter((line, index, all) => line !== "" || index < all.length - 1);
  if (lines.length === 0 || lines[0].split(",").map((value) => value.trim()).join(",") !== accountCsvHeader) return { rows: [], errors: ["1行目の見出しが正しくありません"] };
  const rows: AccountCsvRow[] = [];
  const errors: string[] = [];
  for (let index = 1; index < lines.length; index += 1) {
    const fields = lines[index].split(",").map((value) => value.trim());
    const [loginId = "", displayName = "", roleName = "", facilityValue = ""] = fields;
    if (!loginId || !displayName || !roleName) { errors.push(`行${index + 1}`); continue; }
    rows.push({ loginId, displayName, roleName, facilityNames: facilityValue.split(";").map((value) => value.trim()).filter(Boolean) });
  }
  return { rows: errors.length > 0 ? [] : rows, errors: errors.length > 0 ? [`${Array.from({ length: Math.max(1, lines.length - 1) }, (_, index) => `行${index + 2}`).join("、")}: ログインID、氏名、ロールは必須です`] : [] };
}
