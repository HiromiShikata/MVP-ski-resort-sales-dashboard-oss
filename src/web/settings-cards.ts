import type { ComponentType } from "react";

export type SettingsCard = { id: string; title: string; Component: ComponentType };
type SettingsModule = { settingsCard: SettingsCard };

export function selectSettingsCards(modules: Record<string, SettingsModule>, saas: boolean): SettingsCard[] {
  return saas ? Object.values(modules).map(({ settingsCard }) => settingsCard) : [];
}
