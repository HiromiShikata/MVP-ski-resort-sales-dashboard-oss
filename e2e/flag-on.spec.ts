import { expect, test, type Locator, type Page } from "@playwright/test";
import { APP_BASE_PATH } from "../src/shared/app-path.ts";
import { E2E_LOGIN_ID, E2E_SUPER_ADMIN_LOGIN_ID, E2E_UNASSIGNED_LOGIN_IDS } from "./e2e-account.ts";

const homeHeading = "スキー場売上予測＆分析 ダッシュボード（プロトタイプ）";
const aiPanel = (page: Page) => page.getByRole("complementary", { name: "AI に質問" });

async function signIn(page: Page): Promise<void> {
  await signInAs(page, E2E_LOGIN_ID);
}

async function signInAs(page: Page, loginId: string): Promise<void> {
  await page.goto(`${APP_BASE_PATH}/`);
  await page.getByLabel("ID").fill(loginId);
  await page.getByLabel("パスワード").fill(requiredEnv("E2E_PASSWORD"));
  await page.getByRole("button", { name: "ログイン" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(homeHeading);
}

function requiredEnv(name: string): string {
  const value = process.env[name] ?? "";
  expect(value, `${name} must be set by npm run e2e`).not.toBe("");
  return value;
}

/**
 * A real user scrolls to a control and then taps it.
 * The trial click runs Playwright's actionability and hit-target checks without clicking,
 * so it fails when another element (such as the AI question panel) receives the tap instead of the control.
 */
async function expectReachableAbovePanel(control: Locator): Promise<void> {
  await control.evaluate((element) => element.scrollIntoView({ block: "center" }));
  await control.click({ trial: true, timeout: 3000 });
}

test("a user signs in by ID and password and reaches the home screen with the AI question panel open", async ({ page }) => {
  await signIn(page);
  await expect(aiPanel(page)).toBeVisible();
});

test("every visible control in the page content can be scrolled to and tapped while the AI question panel is open", async ({ page }) => {
  await signIn(page);
  await expect(aiPanel(page)).toBeVisible();
  const contentControls = page
    .getByRole("main")
    .locator("button, a[href], input, select, textarea")
    .filter({ visible: true });
  const controlCount = await contentControls.count();
  expect(controlCount).toBeGreaterThan(0);
  for (let index = 0; index < controlCount; index += 1) {
    await expectReachableAbovePanel(contentControls.nth(index));
  }
});

test("the AI question panel shows its answer or failure in an area that has height inside the panel", async ({ page }) => {
  await signIn(page);
  const panel = aiPanel(page);
  await expect(panel).toBeVisible();
  await panel.getByRole("textbox", { name: "質問を入力" }).fill("来場者数は？");
  await panel.getByRole("button", { name: "送信" }).click();
  const answerOrFailure = panel.getByRole("alert").or(panel.locator("p.whitespace-pre-wrap"));
  await expect(answerOrFailure).toBeVisible();
  const answerArea = panel.locator("div.flex-1");
  const panelBox = await panel.boundingBox();
  const areaBox = await answerArea.boundingBox();
  expect(areaBox?.height ?? 0).toBeGreaterThan(0);
  expect(areaBox?.y ?? 0).toBeGreaterThanOrEqual(panelBox?.y ?? 0);
  expect((areaBox?.y ?? 0) + (areaBox?.height ?? 0)).toBeLessThanOrEqual((panelBox?.y ?? 0) + (panelBox?.height ?? 0));
});

const dashboardScreenLabels = [
  "施設の比較",
  "日別・週別の売上と天気",
  "前売り券のリードタイム",
  "AI売上予測",
  "広告・サイトアクセスと売上",
  "売上の登録",
  "前売り券の入力",
  "広告・サイトアクセスの入力",
  "設定",
];

async function goToScreen(page: Page, label: string): Promise<void> {
  const openMenu = page.getByRole("button", { name: "メニューを開く" });
  if (await openMenu.isVisible()) await openMenu.click();
  await page.getByRole("button", { name: label, exact: true }).first().click();
}

function isPhoneWidth(page: Page): boolean {
  return (page.viewportSize()?.width ?? 0) < 768;
}

test("the AI question panel never covers page content, and sits beside the body on a PC width or above the body on a phone width", async ({ page }) => {
  await signIn(page);
  const panel = aiPanel(page);
  await expect(panel).toBeVisible();
  const body = page.getByRole("main").locator("section > div.grid").first();
  const panelBox = await panel.boundingBox();
  const bodyBox = await body.boundingBox();
  expect(panelBox).not.toBeNull();
  expect(bodyBox).not.toBeNull();
  if (panelBox === null || bodyBox === null) return;
  const intersects = panelBox.x < bodyBox.x + bodyBox.width && bodyBox.x < panelBox.x + panelBox.width && panelBox.y < bodyBox.y + bodyBox.height && bodyBox.y < panelBox.y + panelBox.height;
  expect(intersects).toBe(false);
  if (isPhoneWidth(page)) {
    expect(panelBox.y + panelBox.height).toBeLessThanOrEqual(bodyBox.y);
  } else {
    expect(panelBox.x).toBeGreaterThanOrEqual(bodyBox.x + bodyBox.width);
  }
});

test("a user closes the AI question panel, the page body takes the width back, and the user reopens the panel", async ({ page }) => {
  await signIn(page);
  const panel = aiPanel(page);
  await expect(panel).toBeVisible();
  const body = page.getByRole("main").locator("section > div.grid").first();
  const widthWithPanel = (await body.boundingBox())?.width ?? 0;
  await panel.getByRole("button", { name: "閉じる" }).click();
  await expect(panel).toHaveCount(0);
  const widthWithoutPanel = (await body.boundingBox())?.width ?? 0;
  if (!isPhoneWidth(page)) expect(widthWithoutPanel).toBeGreaterThan(widthWithPanel);
  await page.getByRole("button", { name: "AI に質問", exact: true }).click();
  await expect(aiPanel(page)).toBeVisible();
});

async function expectFitsViewport(page: Page, label: string): Promise<void> {
  await expect(page.locator("header h1")).toContainText(homeHeading);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, `${label} overflows the viewport by ${overflow}px`).toBeLessThanOrEqual(1);
  const titleWidth = (await page.locator("header h1").boundingBox())?.width ?? 0;
  expect(titleWidth, `${label} header title is squeezed to ${titleWidth}px`).toBeGreaterThanOrEqual(120);
}

test("every dashboard screen fits the viewport width without horizontal overflow, and the header title is not squeezed", async ({ page }) => {
  await signIn(page);
  for (const label of dashboardScreenLabels) {
    await goToScreen(page, label);
    await expectFitsViewport(page, label);
  }
  await goToScreen(page, "設定");
  await page.locator("div.rounded-lg", { has: page.getByRole("heading", { level: 3, name: "アカウント発行" }) }).getByRole("button", { name: "開く" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "アカウント発行" })).toBeVisible();
  await expectFitsViewport(page, "アカウント発行");
});

test("a SuperAdmin assigns a tenantless account from アカウント発行, and the account leaves the section", async ({ page }, testInfo) => {
  const unassignedLoginIds: Record<string, string> = E2E_UNASSIGNED_LOGIN_IDS;
  const loginId = unassignedLoginIds[testInfo.project.name] ?? "";
  expect(loginId, `${testInfo.project.name} has no tenantless account`).not.toBe("");
  await signInAs(page, E2E_SUPER_ADMIN_LOGIN_ID);
  await goToScreen(page, "設定");
  await page.locator("div.rounded-lg", { has: page.getByRole("heading", { level: 3, name: "アカウント発行" }) }).getByRole("button", { name: "開く" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "アカウント発行" })).toBeVisible();
  const row = page.locator("li", { has: page.getByText(loginId, { exact: true }) });
  await expect(page.getByRole("heading", { name: "所属のないアカウント" })).toBeVisible();
  await row.getByLabel("ロール").selectOption({ label: "Owner" });
  await row.getByRole("button", { name: "割り当て", exact: true }).click();
  await expect(row).toHaveCount(0);
  await expect(page.getByRole("cell", { name: loginId, exact: true })).toBeVisible();
});

test("a user imports a sales CSV through the UI and sees the imported figure on the dashboard", async ({ page }) => {
  page.setDefaultTimeout(3000);
  await signIn(page);

  await page.locator("#facility-select").selectOption("facility-registration");
  await expect(page.getByRole("heading", { level: 2, name: "施設を登録" })).toBeVisible();
  await page.getByLabel("施設名").fill("E2E スキー場");
  await page.getByLabel("予報区").selectOption("200000");
  await page.getByRole("button", { name: "登録", exact: true }).click();
  await expect(page.locator("#facility-select option", { hasText: "E2E スキー場" })).toHaveCount(1);
  const facilityId = await page.locator("#facility-select").inputValue();

  await page.getByRole("button", { name: "売上の登録" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "CSVファイルでまとめて登録" })).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({
    name: "sales.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(`date,facility,category,sales_yen,visitors\n2026-12-27,${facilityId},lift_ticket,120000,321\n`),
  });
  await expect(page.getByRole("status")).toContainText("1件の売上を登録しました");
  await expect(page.getByRole("cell", { name: "120,000" })).toBeVisible();

  await page.getByRole("button", { name: "施設の比較" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "施設別 比較" })).toBeVisible();
  await expect(page.getByRole("main")).toContainText("12 万円");
});

test("the login screen logs no console error except the 401 of the signed-out session check", async ({ page }) => {
  const consoleMessages: string[] = [];
  page.on("console", (message) => consoleMessages.push(`${message.type()} ${message.location().url} ${message.text()}`));
  page.on("pageerror", (error) => consoleMessages.push(`pageerror ${error.message}`));
  await page.goto(`${APP_BASE_PATH}/`);
  await expect(page.getByRole("button", { name: "ログイン" })).toBeVisible();
  const unexpectedErrors = consoleMessages
    .filter((line) => line.startsWith("error") || line.startsWith("pageerror"))
    .filter((line) => !(line.includes("/api/auth/session") && line.includes("status of 401")));
  expect(unexpectedErrors).toEqual([]);
});
