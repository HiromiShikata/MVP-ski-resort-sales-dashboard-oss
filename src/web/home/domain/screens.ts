export type ScreenKey =
  | "facility-comparison"
  | "daily-sales-weather"
  | "advance-ticket-lead-time"
  | "ai-sales-forecast"
  | "ad-site-access"
  | "hakuba-snow-tourism"
  | "sales-registration"
  | "facility-registration"
  | "advance-ticket-input"
  | "ad-site-access-input"
  | "settings"
  | "settings/facilities"
  | "settings/accounts"
  | "settings/roles"
  | "settings/tenants"
  | "season-pass-sales-plan"
  | "area-visitor-forecast";

export type ScreenEntry = { key: ScreenKey; label: string; folder: string };

export const screenEntries: readonly ScreenEntry[] = [
  { key: "facility-comparison", label: "施設の比較", folder: "screen-facility-comparison" },
  { key: "daily-sales-weather", label: "日別・週別の売上と天気", folder: "screen-daily-sales-weather" },
  { key: "advance-ticket-lead-time", label: "前売り券のリードタイム", folder: "screen-advance-ticket-lead-time" },
  { key: "season-pass-sales-plan", label: "シーズン券・前売り券の販売計画", folder: "screen-season-pass-sales-plan" },
  { key: "ai-sales-forecast", label: "AI売上予測", folder: "screen-sales-forecast" },
  { key: "area-visitor-forecast", label: "白馬エリアの来場者数予測", folder: "screen-area-visitor-forecast" },
  { key: "ad-site-access", label: "広告・サイトアクセスと売上", folder: "screen-ad-site-access" },
  { key: "hakuba-snow-tourism", label: "白馬エリアの雪・気温と利用者数", folder: "screen-hakuba-snow-tourism" },
  { key: "sales-registration", label: "売上の登録", folder: "screen-sales-registration", },
  { key: "facility-registration", label: "施設の登録", folder: "screen-facility-registration", },
  { key: "advance-ticket-input", label: "前売り券の入力", folder: "screen-advance-ticket-input", },
  { key: "ad-site-access-input", label: "広告・サイトアクセスの入力", folder: "screen-ad-site-access-input", },
  { key: "settings", label: "設定", folder: "screen-settings", },
  { key: "settings/facilities", label: "施設", folder: "screen-facility-registration", },
  { key: "settings/accounts", label: "アカウント発行", folder: "screen-account-issuance", },
  { key: "settings/roles", label: "権限管理", folder: "screen-role-management", },
  { key: "settings/tenants", label: "テナント", folder: "screen-tenant-management", },
];

export const defaultScreenKey: ScreenKey = "facility-comparison";

export const periodOptions = [7, 30, 90] as const;
export type PeriodDays = (typeof periodOptions)[number];
export const defaultPeriodDays: PeriodDays = 7;
