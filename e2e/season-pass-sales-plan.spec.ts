import { expect, test, type Locator, type Page } from "@playwright/test";
import { APP_BASE_PATH } from "../src/shared/app-path.ts";
import { E2E_LOGIN_ID, E2E_UNASSIGNED_LOGIN_IDS } from "./e2e-account.ts";

async function signIn(page: Page, loginId = E2E_LOGIN_ID): Promise<void> {
  await page.goto(`${APP_BASE_PATH}/`);
  await page.getByLabel("ID").fill(loginId);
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

async function selectTestFacility(page: Page): Promise<void> {
  const facilitySelect = page.locator("#facility-select");
  if ((await facilitySelect.locator("option", { hasText: "テスト施設" }).count()) === 0) {
    await facilitySelect.selectOption("facility-registration");
    await page.getByLabel("施設名").fill("テスト施設");
    await page.getByLabel("施設種別").last().selectOption({ label: "スキー場" });
    await page.getByLabel("予報区").last().selectOption({ label: "白馬エリア（長野県）" });
    await page.getByRole("button", { name: "登録", exact: true }).click();
    await expect(facilitySelect.locator("option", { hasText: "テスト施設" })).toHaveCount(1);
    await openByMenu(page, "シーズン券・前売り券の販売計画");
  }
  await facilitySelect.selectOption({ label: "テスト施設" });
}

async function drawnBarCount(chart: Locator): Promise<number> {
  return chart.locator(".recharts-bar-rectangle path").evaluateAll((paths) => paths.filter((path) => /v -?[1-9]/.test(path.getAttribute("d") ?? "")).length);
}
async function pathDataLength(paths: Locator): Promise<number> {
  return paths.evaluateAll((elements) => elements.reduce((total, element) => total + (element.getAttribute("d") ?? "").length, 0));
}

test("an owner reaches the season plan from the sidebar and imports a CSV with the three outcomes", async ({ page }) => {
  await signIn(page);
  await openByMenu(page, "シーズン券・前売り券の販売計画");
  await expect(page.getByRole("heading", { name: "シーズン券・前売り券の販売計画", exact: true })).toBeVisible();
  await expect(page.getByText("完売した時期は、公表している販売者が少ないため、傾向を出せません。", { exact: true })).toBeVisible();
  await selectTestFacility(page);
  await page.locator('input[type="file"]').setInputFiles({
    name: "season-plan.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("券の種類,シーズン,段階,販売日,価格,特典,販売枚数,販売数の上限\nシーズン券,2025-26,早割,2025-10-01,100,,2,8\nシーズン券,2025-26,早割,2025-10-03,100,,3,8\nシーズン券,2025-26,通常,2025-10-04,80,,4,8"),
  });
  await page.getByRole("button", { name: "CSVを取り込む" }).click();
  await expect(page.getByText("記録のまま", { exact: true })).toBeVisible();
  await expect(page.getByText(/^計算 1/)).toBeVisible();
  await expect(page.getByText(/^計算 2/)).toBeVisible();
  await expect(page.getByRole("main")).toContainText("8");
  await expect(page.getByRole("main")).toContainText("740");
});

test("a released screen is listed in role management with independent read and write permissions", async ({ page }) => {
  await signIn(page);
  await openByMenu(page, "設定");
  await page.getByRole("heading", { name: "設定", exact: true }).waitFor();
  await page.locator("div.rounded-lg", { has: page.getByRole("heading", { name: "権限管理", exact: true }) }).getByRole("button", { name: "開く" }).click();
  await expect(page.getByRole("heading", { name: "権限管理", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "ロールを追加", exact: true })).toBeVisible();
  await expect(page.getByText("シーズン券・前売り券の販売計画（閲覧）", { exact: true })).toHaveCount(2);
  await expect(page.getByText("シーズン券・前売り券の販売計画（編集）", { exact: true })).toHaveCount(2);
  await expect(page.getByText("来場者数予測（閲覧）", { exact: true })).toHaveCount(2);
  await expect(page.getByText("来場者数予測（編集）", { exact: true })).toHaveCount(2);
});

test("a non-permitted account has no season-plan menu item or direct-url content", async ({ page }, testInfo) => {
  await signIn(page, E2E_UNASSIGNED_LOGIN_IDS[testInfo.project.name as keyof typeof E2E_UNASSIGNED_LOGIN_IDS]);
  await expect(page.getByRole("button", { name: "シーズン券・前売り券の販売計画", exact: true })).toHaveCount(0);
  await page.goto(`${APP_BASE_PATH}/season-pass-sales-plan`);
  await expect(page.getByText("シーズン券・前売り券の販売計画", { exact: true })).toHaveCount(0);
});

test("the market chart draws its bars, line and band as soon as the page shows it", async ({ page }) => {
  await signIn(page);
  await openByMenu(page, "シーズン券・前売り券の販売計画");
  await expect(page.getByRole("heading", { name: "シーズン券・前売り券の販売計画", exact: true })).toBeVisible();
  await selectTestFacility(page);
  const chartHeading = page.getByText("販売中の料金表の件数（件）", { exact: true });
  await expect(chartHeading).toBeVisible();
  const chartBox = chartHeading.locator("xpath=..");
  await expect.poll(() => drawnBarCount(chartBox)).toBeGreaterThan(0);
  const discountHeading = page.getByText("割引率（%）", { exact: true });
  await expect(discountHeading).toBeVisible();
  const discountBox = discountHeading.locator("xpath=..");
  await expect.poll(() => pathDataLength(discountBox.locator(".recharts-line-curve"))).toBeGreaterThan(0);
  await expect.poll(() => pathDataLength(discountBox.locator(".recharts-area-area"))).toBeGreaterThan(0);
});
