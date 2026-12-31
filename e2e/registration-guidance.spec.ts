import { expect, test, type Page } from "@playwright/test";
import { APP_BASE_PATH } from "../src/shared/app-path.ts";
import { E2E_LOGIN_ID } from "./e2e-account.ts";

const guidanceByScreen = {
  "施設の比較": { message: "売上を登録すると、施設ごとの売上と来場者数を表示できます。", action: "売上の登録" },
  "日別・週別の売上と天気": { message: "売上を登録すると、日別・週別の売上と天気の関係を表示できます。", action: "売上の登録" },
  "前売り券のリードタイム": { message: "前売り券の販売を入力すると、利用日の何日前に売れたかを表示できます。", action: "前売り券の入力" },
  "広告・サイトアクセスと売上": { message: "広告・サイトアクセスを入力すると、広告費・サイト訪問・前売り購入の推移を表示できます。", action: "広告・サイトアクセスの入力" },
} as const;

const baseExampleQuestions = ["施設別の売上を比較", "来場者数は？", "前年比は？"] as const;

async function signIn(page: Page, serverBaseURL: string): Promise<void> {
  await page.goto(`${serverBaseURL}${APP_BASE_PATH}/`);
  await page.getByLabel("ID").fill(E2E_LOGIN_ID);
  await page.getByLabel("パスワード").fill(requiredEnv("E2E_PASSWORD"));
  await page.getByRole("button", { name: "ログイン" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("スキー場売上予測＆分析 ダッシュボード（プロトタイプ）");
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

async function openRegistrationScreen(page: Page, label: "施設の登録" | "売上の登録" | "前売り券の入力" | "広告・サイトアクセスの入力" | "アカウント発行"): Promise<void> {
  if (label === "施設の登録") {
    await page.locator("#facility-select").selectOption("facility-registration");
    return;
  }
  if (label === "アカウント発行") {
    await openScreen(page, "設定");
    await page.getByRole("heading", { name: label, exact: true }).locator("../..").getByRole("button", { name: "開く", exact: true }).click();
    return;
  }
  await openScreen(page, label);
}

async function expectExampleQuestions(page: Page, questions: readonly string[]): Promise<void> {
  const panel = page.getByRole("complementary", { name: "AI に質問" });
  const examples = panel.locator('button:not([aria-label="閉じる"])').filter({ hasNotText: "送信" });
  await expect(examples).toHaveCount(questions.length);
  await expect(await examples.allTextContents()).toEqual(questions);
}

async function createEmptyFacility(page: Page, testInfo: { project: { name: string }; testId: string }): Promise<void> {
  const facilityName = `rg-${testInfo.project.name.endsWith("-on") ? "on" : "off"}-${testInfo.testId}`;
  await openRegistrationScreen(page, "施設の登録");
  await page.getByLabel("施設名").fill(facilityName);
  await page.getByLabel("予報区").selectOption({ index: 1 });
  await page.getByRole("button", { name: "登録", exact: true }).click();
  await expect(page.getByRole("cell", { name: facilityName, exact: true })).toBeVisible();
  await page.locator("#facility-select").selectOption({ label: facilityName });
}

test("the four analysis screens follow the registration guidance release switch", async ({ page }, testInfo) => {
  const guidanceReleased = testInfo.project.name.endsWith("-on");
  const serverBaseURL = guidanceReleased ? "http://127.0.0.1:18790" : "http://127.0.0.1:18789";
  await signIn(page, serverBaseURL);
  await createEmptyFacility(page, testInfo);
  for (const [label, message] of Object.entries(guidanceByScreen)) {
    await openScreen(page, label);
    const main = page.getByRole("main");
    const panel = page.getByRole("complementary", { name: "AI に質問" });
    const examples = panel.locator('button:not([aria-label="閉じる"])').filter({ hasNotText: "送信" });
    if (guidanceReleased) {
      const guidance = main.getByText(message.message, { exact: true });
      const action = main.getByRole("button", { name: message.action, exact: true });
      await expect(guidance).toBeVisible();
      await expect(action).toBeVisible();
      await expect(examples).toHaveCount(0);
    } else {
      await expect(main.getByText(message.message, { exact: true })).toHaveCount(0);
      await expect(main.getByRole("button", { name: message.action, exact: true })).toHaveCount(0);
      await expect(examples).toHaveCount(baseExampleQuestions.length);
      await expect(await examples.allTextContents()).toEqual(baseExampleQuestions);
    }
  }
});


test("the facility and account registration screens follow the registration guidance release switch", async ({ page }, testInfo) => {
  const guidanceReleased = testInfo.project.name.endsWith("-on");
  const serverBaseURL = guidanceReleased ? "http://127.0.0.1:18790" : "http://127.0.0.1:18789";
  await signIn(page, serverBaseURL);
  await createEmptyFacility(page, testInfo);

  await openScreen(page, "売上の登録");
  const salesMain = page.getByRole("main");
  if (guidanceReleased) {
    await expect(salesMain.getByRole("columnheader", { name: "見出し" })).toBeVisible();
    await expect(salesMain.getByRole("link", { name: "見本のCSVをダウンロード" })).toBeVisible();
  } else {
    await expect(salesMain.getByText("date,facility,category,sales_yen,visitors", { exact: true })).toBeVisible();
    await expect(salesMain.getByRole("columnheader", { name: "見出し" })).toBeVisible();
    await expect(salesMain.getByRole("link", { name: "サンプルCSVをダウンロード" })).toBeVisible();
  }
  await expectExampleQuestions(page, guidanceReleased ? [] : baseExampleQuestions);

  await openRegistrationScreen(page, "施設の登録");
  const facilityMain = page.getByRole("main");
  const registeredFacilities = facilityMain.getByRole("heading", { name: "登録済みの施設", exact: true }).locator("..");
  const facilityNameUsedForExamples = (await registeredFacilities.getByRole("cell").first().textContent())?.trim() ?? "";
  if (guidanceReleased) {
    await expect(facilityMain.getByRole("columnheader", { name: "見出し" })).toBeVisible();
    await expect(facilityMain.getByRole("link", { name: "見本のCSVをダウンロード" })).toBeVisible();
  } else {
    await expect(facilityMain.getByText("name,type,regionCode", { exact: true })).toBeVisible();
    await expect(facilityMain.getByRole("columnheader", { name: "見出し" })).toHaveCount(0);
  }

  await openRegistrationScreen(page, "アカウント発行");
  const accountMain = page.getByRole("main");
  if (guidanceReleased) {
    await expect(accountMain.getByRole("columnheader", { name: "見出し" })).toBeVisible();
    await expect(accountMain.getByRole("link", { name: "見本のCSVをダウンロード" })).toBeVisible();
  } else {
    await expect(accountMain.getByRole("columnheader", { name: "見出し" })).toHaveCount(0);
    await expect(accountMain.getByRole("heading", { name: "CSVで発行" })).toBeVisible();
  }

  for (const label of ["施設の登録", "前売り券の入力", "広告・サイトアクセスの入力"] as const) {
    await openRegistrationScreen(page, label);
    if (guidanceReleased) {
      await expectExampleQuestions(page, label === "施設の登録" ? [`${facilityNameUsedForExamples}の施設種別は何ですか`, `${facilityNameUsedForExamples}の予報区はどこですか`, "登録している施設はどれですか"] : []);
    } else {
      await expectExampleQuestions(page, baseExampleQuestions);
    }
  }
});
