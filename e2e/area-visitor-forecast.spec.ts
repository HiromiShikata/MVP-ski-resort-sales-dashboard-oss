import { expect, test, type Page } from "@playwright/test";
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

test("an owner reaches the Hakuba forecast from the sidebar and sees the forecast table", async ({ page }, testInfo) => {
  await signIn(page);
  await openByMenu(page, "白馬エリアの来場者数予測");
  await expect(page.getByRole("heading", { name: "白馬エリアの来場者数予測", exact: true })).toBeVisible();
  await expect(page.getByRole("main")).toContainText("12月");
  await expect(page.getByRole("main")).toContainText("1月");
  await expect(page.getByRole("main")).not.toContainText("one_month_ahead_update");
  if (testInfo.project.name === "screens-released-phone") {
    const savedForecastName = page
      .getByRole("heading", { name: "保存した予測", exact: true })
      .locator("xpath=..")
      .locator("tbody th")
      .first();
    const box = await savedForecastName.boundingBox();
    expect(box?.height ?? Infinity).toBeLessThan(40);
  }
});

test("the revenue check table on a phone keeps every fiscal year apart from the figures beside it and inside the screen", async ({ page }) => {
  await signIn(page);
  await openByMenu(page, "白馬エリアの来場者数予測");
  const revenueCheckHeading = page.getByRole("heading", { name: "売上確認", exact: true });
  await expect(revenueCheckHeading).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  const table = revenueCheckHeading.locator("xpath=..").locator("table").first();
  const measurement = await table.evaluate((tableElement) => {
    const textBox = (node: Element) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return range.getBoundingClientRect();
    };
    const rows = Array.from(tableElement.querySelectorAll("tbody tr")).map((row) => {
      const fiscalYearCell = row.querySelector("th");
      const nextCell = row.querySelector("td");
      if (fiscalYearCell === null || nextCell === null) throw new Error("row without a fiscal year or figure cell");
      return {
        fiscalYear: fiscalYearCell.textContent ?? "",
        fiscalYearTextRight: textBox(fiscalYearCell).right,
        nextFigureTextLeft: textBox(nextCell).left,
      };
    });
    return { rows, tableRight: tableElement.getBoundingClientRect().right, viewportWidth: window.innerWidth };
  });
  expect(measurement.rows.length).toBeGreaterThan(0);
  const overlappingFiscalYears = measurement.rows
    .filter((row) => row.fiscalYearTextRight >= row.nextFigureTextLeft)
    .map((row) => `${row.fiscalYear}: text ends at ${row.fiscalYearTextRight.toFixed(1)}, next figure starts at ${row.nextFigureTextLeft.toFixed(1)}`);
  expect(overlappingFiscalYears).toEqual([]);
  expect(measurement.tableRight, "the revenue check table must not extend past the screen").toBeLessThanOrEqual(measurement.viewportWidth);
});

test("a non-permitted account has no area forecast menu item or direct-url content", async ({ page }, testInfo) => {
  await signIn(page, E2E_UNASSIGNED_LOGIN_IDS[testInfo.project.name as keyof typeof E2E_UNASSIGNED_LOGIN_IDS]);
  await expect(page.getByRole("button", { name: "白馬エリアの来場者数予測", exact: true })).toHaveCount(0);
  await page.goto(`${APP_BASE_PATH}/area-visitor-forecast`);
  await expect(page.getByText("白馬エリアの来場者数予測", { exact: true })).toHaveCount(0);
});
