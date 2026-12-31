export const ticketTierSalesLimits = {
  seasonCharacters: 10,
  tierNameCharacters: 100,
  saleDateCharacters: 10,
  perksCharacters: 500,
  csvDataRows: 5000,
  requestBodyBytes: 2 * 1024 * 1024,
} as const;

export const ticketTierSalesLimitMessages = {
  season: "シーズンは10文字以内で入力してください",
  tierName: "段階は100文字以内で入力してください",
  saleDate: "販売日は10文字以内で入力してください",
  perks: "特典は500文字以内で入力してください",
  csvDataRows: "CSVのデータは5,000行までです",
  requestBody: "送信する内容が大きすぎます。2MB以内にしてください",
} as const;

export function ticketTierSalesLengthErrors(record: {
  season: string;
  tierName: string;
  saleDate: string;
  perks: string;
}): string[] {
  const errors: string[] = [];
  if ([...record.season].length > ticketTierSalesLimits.seasonCharacters)
    errors.push(ticketTierSalesLimitMessages.season);
  if ([...record.tierName].length > ticketTierSalesLimits.tierNameCharacters)
    errors.push(ticketTierSalesLimitMessages.tierName);
  if ([...record.saleDate].length > ticketTierSalesLimits.saleDateCharacters)
    errors.push(ticketTierSalesLimitMessages.saleDate);
  if ([...record.perks].length > ticketTierSalesLimits.perksCharacters)
    errors.push(ticketTierSalesLimitMessages.perks);
  return errors;
}

export function ticketTierSalesBodyError(body: string): string | null {
  return new TextEncoder().encode(body).byteLength > ticketTierSalesLimits.requestBodyBytes
    ? ticketTierSalesLimitMessages.requestBody
    : null;
}
