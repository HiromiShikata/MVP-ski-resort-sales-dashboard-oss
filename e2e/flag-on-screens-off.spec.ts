import { expect, test, type Page } from "@playwright/test";
import { APP_BASE_PATH } from "../src/shared/app-path.ts";
import { E2E_LOGIN_ID } from "./e2e-account.ts";

async function signIn(page: Page): Promise<void> {
  await page.goto(`${APP_BASE_PATH}/`);
  await page.getByLabel("ID").fill(E2E_LOGIN_ID);
  await page.getByLabel("パスワード").fill(requiredEnv("E2E_PASSWORD"));
  await page.getByRole("button", { name: "ログイン" }).click();
}
function requiredEnv(name: string): string { const value = process.env[name] ?? ""; expect(value, `${name} must be set by npm run e2e`).not.toBe(""); return value; }
async function openByMenu(page: Page, label: string): Promise<void> {
  const menu = page.getByRole("button", { name: "メニューを開く" });
  let menuVisible: boolean;
  try {
    await menu.waitFor({ state: "visible", timeout: 10000 });
    menuVisible = await menu.isVisible();
  } catch {
    menuVisible = false;
  }
  if (menuVisible) await menu.click();
  await page.getByRole("button", { name: label, exact: true }).click();
}

test("with the screen release switches off, the two screens have no menu item, no direct-url screen and no API values", async ({ page }) => {
  await signIn(page);
  const menu = page.getByRole("button", { name: "メニューを開く" });
  if (await menu.isVisible()) {
    await menu.click();
    await expect(page.getByRole("button", { name: "設定", exact: true })).toBeVisible();
  }
  await expect(page.getByRole("button", { name: "シーズン券・前売り券の販売計画", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "白馬エリアの来場者数予測", exact: true })).toHaveCount(0);
  await page.goto(`${APP_BASE_PATH}/season-pass-sales-plan`);
  await expect(page.getByRole("heading", { name: "シーズン券・前売り券の販売計画", exact: true })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "施設別 比較", exact: true })).toBeVisible();
  await expect(page.getByText("権限がありません")).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { name: "施設別 比較", exact: true })).toBeVisible();
  await expect(page.getByText("権限がありません")).toHaveCount(0);
  await page.goto(`${APP_BASE_PATH}/area-visitor-forecast`);
  await expect(page.getByRole("heading", { name: "白馬エリアの来場者数予測", exact: true })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "施設別 比較", exact: true })).toBeVisible();
  await expect(page.getByText("権限がありません")).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { name: "施設別 比較", exact: true })).toBeVisible();
  await expect(page.getByText("権限がありません")).toHaveCount(0);
  for (const path of ["/api/area-visitor-forecast", "/api/market-ticket-price", "/api/ticket-tier-sales"]) {
    const response = await page.request.get(`${APP_BASE_PATH}${path}`);
    expect(response.status(), path).toBe(404);
  }
});

test("with the screen release switches off, role management omits the two screen permissions", async ({ page }) => {
  await signIn(page);
  await openByMenu(page, "設定");
  await page.locator("div.rounded-lg", { has: page.getByRole("heading", { name: "権限管理", exact: true }) }).getByRole("button", { name: "開く" }).click();
  await expect(page.getByRole("heading", { name: "権限管理", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "ロールを追加", exact: true })).toBeVisible();
  await expect(page.getByText("シーズン券・前売り券の販売計画", { exact: false })).toHaveCount(0);
  await expect(page.getByText("来場者数予測", { exact: false })).toHaveCount(0);
});
