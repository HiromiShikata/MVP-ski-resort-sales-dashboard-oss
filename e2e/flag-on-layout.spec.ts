import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { APP_BASE_PATH } from "../src/shared/app-path.ts";
import { japaneseBusinessDate } from "../src/shared/business-date.ts";
import { E2E_LOGIN_ID, E2E_SUPER_ADMIN_LOGIN_ID } from "./e2e-account.ts";

/**
 * Layout rules for every page the sidebar reaches, for every role, at the PC width (1280) and the
 * smartphone width (390), with the AI question panel open on first load, closed, and reopened.
 * Each rule is a measurement taken from the rendered DOM, not a screenshot comparison.
 */

const phoneWidthBreakpoint = 768;
const panelOpenLabel = "AI に質問";
const titleMinimumWidthPx = 120;
const tableFitRequired: Record<"PC" | "phone", boolean> = { PC: true, phone: false };

type Box = { left: number; right: number; top: number; bottom: number; width: number };

type LayoutMeasurement = {
  viewportWidth: number;
  horizontalOverflowPx: number;
  clippedAtRightEdge: string[];
  perCharacterWrap: string[];
  multilineHeadings: string[];
  titleLines: number;
  titleWidth: number;
  panelPresent: boolean;
  panelPosition: string;
  panelBox: Box | null;
  contentBox: Box | null;
  reopenButtonBox: Box | null;
  contentWidth: number;
  scrollableOverflow: string[];
};

type AuditRow = {
  role: string;
  width: string;
  page: string;
  panel: string;
  check: string;
  result: "PASS" | "FAIL";
  detail: string;
};

async function signIn(page: Page, loginId: string): Promise<void> {
  await page.goto(`${APP_BASE_PATH}/`);
  await page.getByLabel("ID").fill(loginId);
  await page.getByLabel("パスワード").fill(requiredEnv("E2E_PASSWORD"));
  await page.getByRole("button", { name: "ログイン" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("スキー場売上予測＆分析");
}

function requiredEnv(name: string): string {
  const value = process.env[name] ?? "";
  expect(value, `${name} must be set by npm run e2e`).not.toBe("");
  return value;
}

function widthLabel(testInfo: TestInfo): "PC" | "phone" {
  return testInfo.project.name.endsWith("phone") ? "phone" : "PC";
}

async function openMenuIfPhone(page: Page, width: "PC" | "phone"): Promise<void> {
  if (width !== "phone") return;
  const navigation = page.getByRole("navigation", { name: "メニュー" });
  if (await navigation.isVisible()) return;
  await page.getByRole("button", { name: "メニューを開く" }).click();
}

async function listSidebarPages(page: Page, width: "PC" | "phone"): Promise<string[]> {
  await openMenuIfPhone(page, width);
  const names = await page.getByRole("navigation", { name: "メニュー" }).getByRole("button").allInnerTexts();
  return names.map((name) => name.trim()).filter((name) => name !== "");
}

async function goToPage(page: Page, label: string, width: "PC" | "phone"): Promise<void> {
  if (label === "＋ 施設を登録") {
    await page.locator("#facility-select").selectOption("facility-registration");
  } else {
    await openMenuIfPhone(page, width);
    await page.getByRole("button", { name: label, exact: true }).first().click();
  }
  await page.locator("main h1, main h2").first().waitFor({ state: "visible" });
}

const seededFacilityName = "E2E 監査用スキー場";

/**
 * Creates the data the populated tables and charts render, through the same UI a user drives.
 * Each step is idempotent: the facility is registered only when absent, a sales row for the same
 * date and category is overwritten, and the ticket and ad-site rows are only added alongside.
 */
async function seedThroughUi(page: Page, width: "PC" | "phone"): Promise<void> {
  const facilitySelect = page.locator("#facility-select");
  await goToPage(page, "施設の比較", width);
  if ((await facilitySelect.locator("option", { hasText: seededFacilityName }).count()) === 0) {
    await facilitySelect.selectOption("facility-registration");
    await page.getByLabel("施設名").fill(seededFacilityName);
    await page.getByLabel("予報区").selectOption("200000");
    await page.getByRole("button", { name: "登録", exact: true }).click();
    await expect(page.getByRole("option", { name: seededFacilityName })).toHaveCount(1);
  }
  await facilitySelect.selectOption({ label: seededFacilityName });
  const facilityId = await facilitySelect.inputValue();

  await goToPage(page, "売上の登録", width);
  await page.locator('input[type="file"]').setInputFiles({
    name: "sales.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(`date,facility,category,sales_yen,visitors\n2026-12-27,${facilityId},lift_ticket,87000,321\n`),
  });
  await expect(page.getByRole("status")).toContainText("件の売上を登録しました");

  await goToPage(page, "前売り券の入力", width);
  await page.locator("#facility-select").selectOption(facilityId);
  await page.getByLabel("購入日").fill("2026-12-20");
  await page.getByLabel("利用日").fill("2026-12-27");
  await page.getByLabel("枚数").fill("2");
  await page.getByLabel("金額（円）").fill("7000");
  await page.getByRole("button", { name: "登録", exact: true }).click();
  await expect(page.getByRole("heading", { level: 3, name: "登録済みの前売り券" })).toBeVisible();

  await goToPage(page, "広告・サイトアクセスの入力", width);
  await page.locator("#facility-select").selectOption(facilityId);
  await page.getByLabel("日付").fill("2026-12-27");
  await page.getByLabel("広告費（円）").fill("30000");
  await page.getByLabel("表示回数", { exact: true }).fill("12000");
  await page.getByLabel("クリック数").fill("340");
  await page.getByLabel("サイトのアクセス数").fill("910");
  await page.getByRole("button", { name: "登録", exact: true }).click();
  await expect(page.getByRole("button", { name: "登録", exact: true })).toBeEnabled();
}

async function expandSettingsSections(page: Page): Promise<void> {
  const expandButtons = page.getByRole("button", { name: "開く", exact: true });
  let remaining = await expandButtons.count();
  while (remaining > 0) {
    await expandButtons.first().click();
    const next = await expandButtons.count();
    if (next >= remaining) break;
    remaining = next;
  }
}

async function measureLayout(page: Page): Promise<LayoutMeasurement> {
  return page.evaluate((phoneBreakpoint) => {
    type InPageBox = { left: number; right: number; top: number; bottom: number; width: number };
    const boxOf = (rect: DOMRect): InPageBox => ({ left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width });
    const isRendered = (element: Element): boolean => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none";
    };
    const describe = (element: Element): string =>
      `${element.tagName.toLowerCase()}.${(element.getAttribute("class") ?? "").slice(0, 40)} "${(element.textContent ?? "").trim().slice(0, 20)}"`;
    const lineCount = (element: Element): number => {
      const tops = new Set<number>();
      element.childNodes.forEach((node) => {
        if (node.nodeType !== Node.TEXT_NODE || (node.textContent ?? "").trim() === "") return;
        const range = document.createRange();
        range.selectNodeContents(node);
        Array.from(range.getClientRects()).forEach((rect) => {
          if (rect.width > 0 && rect.height > 0) tops.add(Math.round(rect.top));
        });
      });
      return tops.size;
    };
    const hasScrollAncestor = (element: Element): boolean => {
      for (let node = element.parentElement; node; node = node.parentElement) {
        const overflowX = getComputedStyle(node).overflowX;
        if (overflowX === "auto" || overflowX === "scroll") return true;
      }
      return false;
    };
    const viewportWidth = document.documentElement.clientWidth;
    const elements = Array.from(document.querySelectorAll("main *, aside *")).filter(isRendered);
    const clippedAtRightEdge: string[] = [];
    const perCharacterWrap: string[] = [];
    const multilineHeadings: string[] = [];
    const headingLineLimit = viewportWidth >= phoneBreakpoint ? 1 : 2;
    for (const element of elements) {
      if (element.getBoundingClientRect().right > viewportWidth + 1 && !hasScrollAncestor(element)) {
        clippedAtRightEdge.push(describe(element));
      }
      const ownText = Array.from(element.childNodes)
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent ?? "")
        .join("")
        .trim();
      if (ownText.length >= 3) {
        const lines = lineCount(element);
        if (lines >= 3 && ownText.length / lines < 2.5) perCharacterWrap.push(`${describe(element)} lines=${lines}`);
      }
      if (/^H[1-3]$/.test(element.tagName) && lineCount(element) > headingLineLimit) {
        multilineHeadings.push(`${describe(element)} lines=${lineCount(element)}`);
      }
    }
    const title = document.querySelector("main header h1");
    const layout = document.querySelector("main")?.lastElementChild ?? null;
    const panel = document.querySelector<HTMLElement>('aside[aria-label="AI に質問"]');
    const contentElement = layout ? (Array.from(layout.children).find((child) => child.tagName === "DIV") ?? null) : null;
    const reopenButton = layout
      ? (Array.from(layout.children).find((child) => child.tagName === "BUTTON" && (child.textContent ?? "").trim() === "AI に質問") ?? null)
      : null;
    return {
      viewportWidth,
      horizontalOverflowPx: document.documentElement.scrollWidth - viewportWidth,
      clippedAtRightEdge: clippedAtRightEdge.slice(0, 8),
      perCharacterWrap: perCharacterWrap.slice(0, 8),
      multilineHeadings: multilineHeadings.slice(0, 8),
      titleLines: title ? lineCount(title) : 0,
      titleWidth: title ? title.getBoundingClientRect().width : 0,
      panelPresent: panel !== null,
      panelPosition: panel ? getComputedStyle(panel).position : "",
      panelBox: panel ? boxOf(panel.getBoundingClientRect()) : null,
      contentBox: contentElement ? boxOf(contentElement.getBoundingClientRect()) : null,
      reopenButtonBox: reopenButton ? boxOf(reopenButton.getBoundingClientRect()) : null,
      contentWidth: contentElement ? contentElement.getBoundingClientRect().width : 0,
      scrollableOverflow: Array.from(document.querySelectorAll("main table, main *"))
        .filter((element) => element.tagName === "TABLE" || ["auto", "scroll"].includes(getComputedStyle(element).overflowX))
        .filter((element) => element.scrollWidth > element.clientWidth + 1)
        .map((element) => describe(element))
        .slice(0, 8),
    };
  }, phoneWidthBreakpoint);
}

function overlaps(first: Box, second: Box): boolean {
  const horizontal = Math.min(first.right, second.right) - Math.max(first.left, second.left);
  const vertical = Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top);
  return horizontal > 1 && vertical > 1;
}

function evaluateRules(
  role: string,
  width: "PC" | "phone",
  page: string,
  panel: "open" | "closed",
  measurement: LayoutMeasurement,
): AuditRow[] {
  const row = (check: string, ok: boolean, detail: string): AuditRow => ({
    role,
    width,
    page,
    panel,
    check,
    result: ok ? "PASS" : "FAIL",
    detail: ok ? "" : detail,
  });
  const rows: AuditRow[] = [
    row("page does not scroll horizontally", measurement.horizontalOverflowPx <= 1, `${measurement.horizontalOverflowPx}px`),
    row("no element is cut at the right edge", measurement.clippedAtRightEdge.length === 0, measurement.clippedAtRightEdge.join(" | ")),
    row("no text wraps one character per line", measurement.perCharacterWrap.length === 0, measurement.perCharacterWrap.join(" | ")),
    row("no heading wraps onto extra lines", measurement.multilineHeadings.length === 0, measurement.multilineHeadings.join(" | ")),
    row(
      "header title is not squeezed",
      measurement.titleLines === 1 && measurement.titleWidth >= titleMinimumWidthPx,
      `lines=${measurement.titleLines} width=${Math.round(measurement.titleWidth)}px`,
    ),
  ];
  rows.push(
    row(
      "tables and scroll containers fit without horizontal scrolling at the PC width",
      measurement.scrollableOverflow.length === 0 || tableFitRequired[width] === false,
      measurement.scrollableOverflow.join(" | "),
    ),
  );
  const viewportRight = measurement.viewportWidth + 1;
  if (panel === "open") {
    const panelBox = measurement.panelBox;
    const contentBox = measurement.contentBox;
    const placedInFlow = ["static", "relative", "sticky"].includes(measurement.panelPosition);
    rows.push(
      row("AI question panel is present when open", measurement.panelPresent && panelBox !== null, "panel not found"),
      row(
        "AI question panel is in the page flow, not fixed or overlaid",
        placedInFlow,
        `position=${measurement.panelPosition}`,
      ),
      row(
        "AI question panel does not overlap page content",
        panelBox !== null && contentBox !== null && !overlaps(panelBox, contentBox),
        `panel=${JSON.stringify(panelBox)} content=${JSON.stringify(contentBox)}`,
      ),
      row(
        "AI question panel stays inside the viewport",
        panelBox !== null && panelBox.right <= viewportRight,
        `panel right=${Math.round(panelBox?.right ?? 0)}`,
      ),
    );
  } else {
    rows.push(
      row("AI question panel is absent when closed", !measurement.panelPresent, "panel still present"),
      row(
        "reopen button is visible inside the viewport when closed",
        measurement.reopenButtonBox !== null && measurement.reopenButtonBox.right <= viewportRight,
        `reopen=${JSON.stringify(measurement.reopenButtonBox)}`,
      ),
    );
  }
  return rows;
}

function formatTable(rows: AuditRow[]): string {
  const header = "role | width | page | panel | check | result | detail";
  const lines = rows.map((item) => [item.role, item.width, item.page, item.panel, item.check, item.result, item.detail].join(" | "));
  return [header, ...lines].join("\n");
}

async function auditPages(
  page: Page,
  testInfo: TestInfo,
  role: string,
  panel: "open" | "closed",
  labels: readonly string[],
  rows: AuditRow[],
  contentWidths: Map<string, number>,
): Promise<void> {
  const width = widthLabel(testInfo);
  for (const label of labels) {
    await goToPage(page, label, width);
    if (label === "設定") await expandSettingsSections(page);
    const measurement = await measureLayout(page);
    rows.push(...evaluateRules(role, width, label, panel, measurement));
    contentWidths.set(`${panel}:${label}`, measurement.contentWidth);
  }
}

for (const [role, loginId] of [
  ["Owner", E2E_LOGIN_ID],
  ["SuperAdmin", E2E_SUPER_ADMIN_LOGIN_ID],
] as const) {
  test(`${role} reaches every sidebar page with the AI question panel open, closed and reopened without a layout break`, async ({ page }, testInfo) => {
    test.setTimeout(170_000);
    const width = widthLabel(testInfo);
    const rows: AuditRow[] = [];
    const contentWidths = new Map<string, number>();

    await signIn(page, loginId);
    await expect(page.getByRole("complementary", { name: panelOpenLabel })).toBeVisible();
    await seedThroughUi(page, width);
    const labels = [...(await listSidebarPages(page, width)), "＋ 施設を登録"];

    await auditPages(page, testInfo, role, "open", labels, rows, contentWidths);

    await page.getByRole("button", { name: "閉じる", exact: true }).click();
    await expect(page.getByRole("complementary", { name: panelOpenLabel })).toHaveCount(0);
    await auditPages(page, testInfo, role, "closed", labels, rows, contentWidths);

    await page.getByRole("button", { name: panelOpenLabel, exact: true }).click();
    await expect(page.getByRole("complementary", { name: panelOpenLabel })).toBeVisible();
    await goToPage(page, labels[0], width);
    const reopened = await measureLayout(page);
    rows.push(...evaluateRules(role, width, `${labels[0]} (reopened)`, "open", reopened));

    for (const label of labels) {
      const openWidth = contentWidths.get(`open:${label}`) ?? 0;
      const closedWidth = contentWidths.get(`closed:${label}`) ?? 0;
      const narrows = width === "PC" ? openWidth < closedWidth - 100 : Math.abs(openWidth - closedWidth) <= 1;
      rows.push({
        role,
        width,
        page: label,
        panel: "open vs closed",
        check: width === "PC" ? "open panel narrows the content and closing restores its width" : "open panel keeps the content width on a phone",
        result: narrows ? "PASS" : "FAIL",
        detail: narrows ? "" : `open=${Math.round(openWidth)}px closed=${Math.round(closedWidth)}px`,
      });
    }

    const failed = rows.filter((item) => item.result === "FAIL");
    console.log(`LAYOUT AUDIT ${role} ${width} rows=${rows.length} failed=${failed.length}\n${formatTable(rows)}`);
    expect(failed, formatTable(failed)).toEqual([]);
  });
}

test("flag-on target screens keep tables and scroll containers within the viewport", async ({ page }, testInfo) => {
  const width = widthLabel(testInfo);
  test.skip(width === "phone", "phone width lets tables scroll inside their containers");
  await signIn(page, E2E_SUPER_ADMIN_LOGIN_ID);
  for (const label of ["施設の比較", "広告・サイトアクセスと売上", "前売り券の入力", "広告・サイトアクセスの入力", "アカウント発行"]) {
    if (label === "アカウント発行") {
      await goToPage(page, "設定", width);
      await page.locator("div.rounded-lg", { has: page.getByRole("heading", { level: 3, name: "アカウント発行" }) }).getByRole("button", { name: "開く" }).click();
      await expect(page.getByRole("heading", { level: 2, name: "アカウント発行" })).toBeVisible();
    } else {
      await goToPage(page, label, width);
    }
    const violations = await page.evaluate(() => {
      const elements = [
        ...Array.from(document.querySelectorAll("main table")),
        ...Array.from(document.querySelectorAll("main *")).filter((element) => ["auto", "scroll"].includes(getComputedStyle(element).overflowX)),
      ];
      return elements.filter((element) => element.scrollWidth > element.clientWidth + 1).map((element) => element.tagName.toLowerCase());
    });
    expect(violations, `${label} has horizontal overflow`).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1280 + 1);
  }
});

test("sales registration keeps date and category controls inside their parents and viewport", async ({ page }, testInfo) => {
  const width = widthLabel(testInfo);
  await signIn(page, E2E_SUPER_ADMIN_LOGIN_ID);
  await goToPage(page, "売上の登録", width);
  const measurements = await page.evaluate(() => {
    const date = document.querySelector<HTMLInputElement>('input[type="date"]');
    const category = document.querySelector("select");
    const dateText = (() => {
      if (date === null) return { textWidth: Number.POSITIVE_INFINITY, contentWidth: 0 };
      const style = getComputedStyle(date);
      const probe = document.createElement("span");
      probe.textContent = "12/28/2026";
      probe.style.font = style.font;
      probe.style.whiteSpace = "nowrap";
      document.body.append(probe);
      const textWidth = probe.getBoundingClientRect().width;
      probe.remove();
      return { textWidth, contentWidth: date.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) };
    })();
    const controls = [date, category].map((element) => {
      const rect = element?.getBoundingClientRect();
      const parent = element?.parentElement?.getBoundingClientRect();
      return {
        insideViewport: rect !== undefined && rect.right <= document.documentElement.clientWidth + 1,
        insideParent: rect !== undefined && parent !== undefined && rect.left >= parent.left - 1 && rect.right <= parent.right + 1,
        scrollFits: element !== null && element !== undefined && element.scrollWidth <= element.clientWidth + 1,
        value: element?.getAttribute("value") ?? "",
      };
    });
    const japanTimeOffsetMs = 9 * 60 * 60 * 1000;
    const dayMs = 24 * 60 * 60 * 1000;
    const japanDate = (calendarDayOffset: number): string =>
      new Date(Date.now() + japanTimeOffsetMs + calendarDayOffset * dayMs).toISOString().slice(0, 10);
    return { controls, dateText, currentJapanDate: japanDate(0), previousJapanDate: japanDate(-1) };
  });
  const calendarIndicatorReservePx = 24;
  expect(measurements.controls).toHaveLength(2);
  expect(measurements.controls.every((control) => control.insideViewport && control.insideParent && control.scrollFits)).toBe(true);
  expect(measurements.dateText.textWidth + calendarIndicatorReservePx).toBeLessThanOrEqual(measurements.dateText.contentWidth);
  expect(measurements.controls[0]?.value).toBe(japaneseBusinessDate(new Date()));
});

test("daily sales weather view keeps 日別 and 週別 buttons on one line at both widths", async ({ page }, testInfo) => {
  await signIn(page, E2E_SUPER_ADMIN_LOGIN_ID);
  await goToPage(page, "日別・週別の売上と天気", widthLabel(testInfo));
  await page.locator('[role="group"][aria-label="集計の単位"]').evaluate((group) => {
    const badge = group.previousElementSibling;
    if (badge !== null) badge.textContent = "気象庁の観測データを参照して集計した出典の表示名";
  });
  const buttons = await page.getByRole("button", { name: /^(日別|週別)$/ }).evaluateAll((elements) =>
    elements.map((button) => {
      const range = document.createRange();
      range.selectNodeContents(button);
      return {
        lines: new Set(Array.from(range.getClientRects()).map((rect) => Math.round(rect.top))).size,
        textHeight: range.getBoundingClientRect().height,
        fontSize: Number.parseFloat(getComputedStyle(button).fontSize),
      };
    }),
  );
  expect(buttons).toHaveLength(2);
  expect(buttons.map(({ lines }) => lines)).toEqual([1, 1]);
  expect(buttons.every(({ textHeight, fontSize }) => textHeight <= fontSize * 1.6)).toBe(true);
});


test("the snow and tourism screen shows every x-axis label, keeps axis names clear of the legend, keeps the vertical axis name whole, keeps source text inside the viewport, and keeps season and month names on one line", async ({ page }, testInfo) => {
  const width = widthLabel(testInfo);
  await signIn(page, E2E_LOGIN_ID);
  await goToPage(page, "白馬エリアの雪・気温と利用者数", width);
  const snowChart = page.locator(".recharts-wrapper").nth(0);
  const temperatureChart = page.locator(".recharts-wrapper").nth(1);
  const tourismChart = page.locator(".recharts-wrapper").nth(2);

  for (const chart of [snowChart, temperatureChart]) {
    const ticks = chart.locator(".recharts-xAxis-tick-labels .recharts-cartesian-axis-tick-value");
    await expect(ticks).toHaveCount(10);
    await expect(ticks.filter({ hasText: "2024-25" })).toHaveCount(1);
  }
  await expect(tourismChart.locator(".recharts-xAxis-tick-labels .recharts-cartesian-axis-tick-value")).toHaveCount(5);

  const boxOf = async (locator: Locator) => {
    const box = await locator.boundingBox();
    expect(box).not.toBeNull();
    return box ?? { x: 0, y: 0, width: 0, height: 0 };
  };
  const overlaps = (first: { x: number; y: number; width: number; height: number }, second: { x: number; y: number; width: number; height: number }) =>
    !(first.x + first.width <= second.x || second.x + second.width <= first.x || first.y + first.height <= second.y || second.y + second.height <= first.y);

  for (const [chart, axisName] of [
    [snowChart, "シーズン"],
    [temperatureChart, "シーズン"],
    [tourismChart, "年（暦年）"],
  ] as const) {
    const legend = await boxOf(chart.locator(".recharts-legend-wrapper"));
    const axisLabel = await boxOf(chart.locator("text.recharts-label", { hasText: axisName }));
    expect(overlaps(legend, axisLabel), `${axisName} overlaps the legend`).toBe(false);
  }

  const verticalName = await boxOf(page.getByText("縦軸：延べ利用者数（百人）"));
  const chartBox = await boxOf(tourismChart);
  expect(verticalName.x).toBeGreaterThanOrEqual(chartBox.x);
  expect(verticalName.x + verticalName.width).toBeLessThanOrEqual(chartBox.x + chartBox.width + 1);

  const viewportWidth = page.viewportSize()?.width ?? 0;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewportWidth);

  const seasonName = await boxOf(page.getByRole("rowheader", { name: "2016-17", exact: true }));
  const monthName = await boxOf(page.getByRole("rowheader", { name: "12月", exact: true }).first());
  expect(seasonName.height).toBeLessThan(36);
  expect(monthName.height).toBeLessThan(36);
});
