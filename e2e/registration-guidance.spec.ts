import { expect, test, type Page } from "@playwright/test";
import { APP_BASE_PATH } from "../src/shared/app-path.ts";
import { E2E_LOGIN_ID } from "./e2e-account.ts";

const guidanceByScreen = {
  "施設の比較": "施設と売上を登録すると、施設ごとの売上と来場者数を表示できます。",
  "日別・週別の売上と天気": "施設と売上を登録すると、日別・週別の売上と天気の関係を表示できます。",
  "前売り券のリードタイム": "施設と前売り券の販売を登録すると、利用日の何日前に売れたかを表示できます。",
  "広告・サイトアクセスと売上": "施設と広告・サイトアクセスを登録すると、広告費・サイト訪問・前売り購入の推移を表示できます。",
} as const;

async function signIn(page: Page, serverBaseURL: string): Promise<void> {
  await page.goto(`${serverBaseURL}${APP_BASE_PATH}/`);
  await page.getByLabel("ID").fill(E2E_LOGIN_ID);
  await page.getByLabel("パスワード").fill(requiredEnv("E2E_PASSWORD"));
  await page.getByRole("button", { name: "ログイン" }).click();
}

function requiredEnv(name: string): string {
  const value = process.env[name] ?? "";
  expect(value, `${name} must be set by npm run e2e`).not.toBe("");
  return value;
}

async function openScreen(page: Page, label: string): Promise<void> {
  const menu = page.getByRole("button", { name: "メニューを開く" });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole("button", { name: label, exact: true }).click();
}

test("the four analysis screens follow the registration guidance release switch", async ({ page }, testInfo) => {
  const guidanceReleased = testInfo.project.name.endsWith("-on");
  const serverBaseURL = testInfo.project.use.baseURL ?? "";
  expect(serverBaseURL).not.toBe("");
  await signIn(page, serverBaseURL);
  for (const [label, message] of Object.entries(guidanceByScreen)) {
    await openScreen(page, label);
    const main = page.getByRole("main");
    const panel = page.getByRole("complementary", { name: "AI に質問" });
    const examples = panel.getByRole("button").filter({ hasText: /.+/ }).filter({ hasNotText: "送信" });
    if (guidanceReleased) {
      await expect(main.getByText(message, { exact: true })).toHaveCount(1);
      await expect(main.getByText(message, { exact: true })).toBeVisible();
      await expect(main.getByRole("button", { name: "施設の登録", exact: true })).toHaveCount(1);
      await expect(main.getByRole("button", { name: "施設の登録", exact: true })).toBeVisible();
      await expect(examples).toHaveCount(3);
    } else {
      await expect(main.getByText(message, { exact: true })).toHaveCount(0);
      await expect(main.getByRole("button", { name: "施設の登録", exact: true })).toHaveCount(0);
      await expect(examples).toHaveCount(0);
    }
  }
});
