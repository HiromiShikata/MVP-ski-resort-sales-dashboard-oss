import { StrictMode } from "react";
import type { ComponentType } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { RootPage } from "./root";
import { selectPublicPage } from "./public-pages";
import { selectSettingsCards } from "./settings-cards";

const publicPageModules = import.meta.glob("./public-*/index.tsx", { eager: true }) as Record<string, { publicPath: string; default: ComponentType }>;
const settingsCardModules = import.meta.glob("./screen-settings-*/index.tsx", { eager: true }) as Record<string, { settingsCard: { id: string; title: string; Component: ComponentType } }>;
const publicPage = selectPublicPage(publicPageModules, window.location.pathname, typeof __SAAS_BUILD__ !== "undefined" && __SAAS_BUILD__);
const settingsCards = selectSettingsCards(settingsCardModules, typeof __SAAS_BUILD__ !== "undefined" && __SAAS_BUILD__);
const PublicPage = publicPage;

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    {PublicPage ? <PublicPage /> : <RootPage settingsCards={settingsCards} />}
  </StrictMode>,
);
