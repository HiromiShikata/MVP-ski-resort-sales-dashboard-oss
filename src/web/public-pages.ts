import type { ComponentType } from "react";

type PublicPageModule = { publicPath: string; default: ComponentType };

export function selectPublicPage(modules: Record<string, PublicPageModule>, pathname: string, saas: boolean): ComponentType | null {
  if (!saas) return null;
  return Object.values(modules).find((module) => module.publicPath === pathname)?.default ?? null;
}
