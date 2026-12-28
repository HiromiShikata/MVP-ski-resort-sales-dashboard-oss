import type { Area } from "../../domain/auth/permission";

export type SettingsCardKey = "facilities" | "accounts" | "roles" | "tenants";
export type SettingsScreenKey =
  | "settings/facilities"
  | "settings/accounts"
  | "settings/roles"
  | "settings/tenants";

export type SettingsAreaDefinition = {
  cardKey: SettingsCardKey;
  title: string;
  area: Area;
  screenKey: SettingsScreenKey;
};

export const settingsAreaDefinitions = [
  {
    cardKey: "facilities",
    title: "施設登録",
    area: "facility-registration",
    screenKey: "settings/facilities",
  },
  {
    cardKey: "accounts",
    title: "アカウント発行",
    area: "account-issuance",
    screenKey: "settings/accounts",
  },
  {
    cardKey: "roles",
    title: "権限管理",
    area: "permission-management",
    screenKey: "settings/roles",
  },
  {
    cardKey: "tenants",
    title: "テナント",
    area: "tenant-management",
    screenKey: "settings/tenants",
  },
] as const satisfies readonly SettingsAreaDefinition[];
