import { screenEntries } from "../../domain/screens";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { facilityTypeOptions } from "../../../domain/facility";
import { HomeView } from "./HomeView";

const facilities = [
  { id: "facility-1", name: "北の森" },
  { id: "facility-2", name: "白樺高原" },
  { id: "facility-3", name: "雪渓リゾート" },
  { id: "facility-4", name: "山麓スキー場" },
];

describe("HomeView", () => {
  it("pins the main content container width classes", () => {
    const html = renderToStaticMarkup(
      <HomeView
        user={{ id: "user-1", loginId: "login-1", displayName: "利用者" }}
        onLogout={() => undefined}
        logoutFailure={null}
        facilities={[]}
        selectedFacilityId=""
        onFacilityChange={() => undefined}
        facilityTypes={facilityTypeOptions}
        selectedFacilityTypeId="ski_resort"
        onFacilityTypeChange={() => undefined}
        screens={screenEntries}
        activeScreenKey="facility-comparison"
        onSelectScreen={() => undefined}
        periodDays={7}
        onPeriodChange={() => undefined}
        content={<p>本文</p>}
      />,
    );

    expect(html).toContain(
      '<section class="flex min-w-0 flex-col gap-4 p-4 sm:p-6 md:flex-row md:items-start"><div class="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-4"><p>本文</p></div></section>',
    );
  });

  it("renders the facility select as a single-line control on the facility registration screen", () => {
    const html = renderToStaticMarkup(
      <HomeView
        user={{ id: "user-1", loginId: "login-1", displayName: "利用者" }}
        onLogout={() => undefined}
        logoutFailure={null}
        facilities={facilities}
        selectedFacilityId=""
        onFacilityChange={() => undefined}
        facilityTypes={facilityTypeOptions}
        selectedFacilityTypeId="ski_resort"
        onFacilityTypeChange={() => undefined}
        screens={screenEntries}
        activeScreenKey="facility-registration"
        onSelectScreen={() => undefined}
        periodDays={7}
        onPeriodChange={() => undefined}
        content={null}
      />,
    );

    const select = html.match(/<select id="facility-select"[^>]*>/)?.[0] ?? "";
    expect(select).not.toBe("");
    expect(select).not.toContain("size=");
  });

  it("keeps settings as the only management menu item and facility registration in settings", () => {
    const html = renderToStaticMarkup(
      <HomeView
        user={{ id: "user-1", loginId: "login-1", displayName: "利用者" }}
        onLogout={() => undefined}
        logoutFailure={null}
        facilities={[]}
        selectedFacilityId=""
        onFacilityChange={() => undefined}
        facilityTypes={facilityTypeOptions}
        selectedFacilityTypeId="ski_resort"
        onFacilityTypeChange={() => undefined}
        screens={screenEntries}
        activeScreenKey="settings"
        onSelectScreen={() => undefined}
        periodDays={7}
        onPeriodChange={() => undefined}
        content={null}
      />,
    );
    const management = html.match(/管理<\/p>([\s\S]*?)<\/div>/)?.[1] ?? "";
    const input = html.match(/入力<\/p>([\s\S]*?)<\/div>/)?.[1] ?? "";
    expect(management).toContain("設定");
    expect(management).not.toContain("施設登録");
    expect(management).not.toContain("アカウント発行");
    expect(input).not.toContain("施設登録");
  });
  it("shows the registration choice and no invented facility when no facility is registered", () => {
    const html = renderToStaticMarkup(
      <HomeView
        user={{ id: "user-1", loginId: "login-1", displayName: "利用者" }}
        onLogout={() => undefined}
        logoutFailure={null}
        facilities={[]}
        selectedFacilityId=""
        onFacilityChange={() => undefined}
        facilityTypes={facilityTypeOptions}
        selectedFacilityTypeId="ski_resort"
        onFacilityTypeChange={() => undefined}
        screens={screenEntries}
        activeScreenKey="facility-comparison"
        onSelectScreen={() => undefined}
        periodDays={7}
        onPeriodChange={() => undefined}
        content={null}
      />,
    );
    expect(html).toContain("施設を選択");
    expect(html).toContain("＋ 施設を登録");
    for (const facility of facilities)
      expect(html).not.toContain(facility.name);
  });

  it("keeps the facility registration choice in the facility select while facilities are registered", () => {
    const html = renderToStaticMarkup(
      <HomeView
        user={{ id: "user-1", loginId: "login-1", displayName: "利用者" }}
        onLogout={() => undefined}
        logoutFailure={null}
        facilities={facilities}
        selectedFacilityId="facility-1"
        onFacilityChange={() => undefined}
        facilityTypes={facilityTypeOptions}
        selectedFacilityTypeId="ski_resort"
        onFacilityTypeChange={() => undefined}
        screens={screenEntries}
        activeScreenKey="facility-comparison"
        onSelectScreen={() => undefined}
        periodDays={7}
        onPeriodChange={() => undefined}
        content={null}
      />,
    );
    expect(html).toContain("＋ 施設を登録");
  });

  it("renders the AI question panel inside the layout root so it shares the page tree with the content", () => {
    const html = renderToStaticMarkup(
      <HomeView
        user={{ id: "user-1", loginId: "login-1", displayName: "利用者" }}
        onLogout={() => undefined}
        logoutFailure={null}
        facilities={facilities}
        selectedFacilityId="facility-1"
        onFacilityChange={() => undefined}
        facilityTypes={facilityTypeOptions}
        selectedFacilityTypeId="ski_resort"
        onFacilityTypeChange={() => undefined}
        screens={screenEntries}
        activeScreenKey="facility-comparison"
        onSelectScreen={() => undefined}
        periodDays={7}
        onPeriodChange={() => undefined}
        content={<p>画面の内容</p>}
        aiQuestionPanel={<aside aria-label="AI に質問">質問の枠</aside>}
      />,
    );
    const root = html.slice(0, html.indexOf('>') + 1);
    expect(root).toBe('<div class="flex min-h-screen overflow-x-hidden bg-[#F6F7F9] text-[#1B2A41]">');
    expect(html.indexOf("質問の枠")).toBeGreaterThan(-1);
    expect(html.indexOf("質問の枠")).toBeLessThan(html.indexOf("画面の内容"));
    expect(html.lastIndexOf("</div>")).toBeGreaterThan(html.indexOf("質問の枠"));
  });

  it("renders the title, the display name and the logout button", () => {
    const html = renderToStaticMarkup(
      <HomeView
        user={{ id: "user-1", loginId: "login-1", displayName: "利用者" }}
        onLogout={() => undefined}
        logoutFailure={null}
        facilities={facilities}
        selectedFacilityId="facility-1"
        onFacilityChange={() => undefined}
        facilityTypes={facilityTypeOptions}
        selectedFacilityTypeId="ski_resort"
        onFacilityTypeChange={() => undefined}
        screens={screenEntries}
        activeScreenKey="facility-comparison"
        onSelectScreen={() => undefined}
        periodDays={7}
        onPeriodChange={() => undefined}
        content={null}
      />,
    );
    expect(html).toContain(
      "スキー場売上予測＆分析 ダッシュボード（プロトタイプ）",
    );
    expect(html).toContain("利用者");
    expect(html).toContain("ログアウト");
  });

  it("renders the facility and facility type selects with their options", () => {
    const html = renderToStaticMarkup(
      <HomeView
        user={{ id: "user-1", loginId: "login-1", displayName: "利用者" }}
        onLogout={() => undefined}
        logoutFailure={null}
        facilities={facilities}
        selectedFacilityId="facility-1"
        onFacilityChange={() => undefined}
        facilityTypes={facilityTypeOptions}
        selectedFacilityTypeId="ski_resort"
        onFacilityTypeChange={() => undefined}
        screens={screenEntries}
        activeScreenKey="facility-comparison"
        onSelectScreen={() => undefined}
        periodDays={7}
        onPeriodChange={() => undefined}
        content={null}
      />,
    );
    expect(html).toContain('for="facility-select"');
    expect(html).toContain(">施設</label>");
    expect(html).toContain('for="facility-type-select"');
    expect(html).toContain(">施設種別</label>");
    expect(html.match(/<select /g)).toHaveLength(3);
    for (const facility of facilities) {
      expect(html).toContain(`>${facility.name}</option>`);
    }
    for (const facilityType of facilityTypeOptions)
      expect(html).toContain(`>${facilityType.name}</option>`);
  });

  it("passes the selected facility and facility type through to the selects", () => {
    const html = renderToStaticMarkup(
      <HomeView
        user={{ id: "user-1", loginId: "login-1", displayName: "利用者" }}
        onLogout={() => undefined}
        logoutFailure={null}
        facilities={facilities}
        selectedFacilityId="facility-3"
        onFacilityChange={() => undefined}
        facilityTypes={facilityTypeOptions}
        selectedFacilityTypeId="other"
        onFacilityTypeChange={() => undefined}
        screens={screenEntries}
        activeScreenKey="facility-comparison"
        onSelectScreen={() => undefined}
        periodDays={7}
        onPeriodChange={() => undefined}
        content={null}
      />,
    );
    expect(html).toContain(
      '<option value="facility-3" selected="">雪渓リゾート</option>',
    );
    expect(html).toContain('<option value="other" selected="">その他</option>');
    expect(html).not.toContain('<option value="facility-1" selected="">');
    expect(html).not.toContain('<option value="ski_resort" selected="">');
  });

  it.each([
    { logoutFailure: "communication_failed" as const, shown: true },
    { logoutFailure: null, shown: false },
  ])(
    "shows the logout failure alert only when logoutFailure is $logoutFailure",
    ({ logoutFailure, shown }) => {
      const html = renderToStaticMarkup(
        <HomeView
          user={{ id: "user-1", loginId: "login-1", displayName: "利用者" }}
          onLogout={() => undefined}
          logoutFailure={logoutFailure}
          facilities={facilities}
          selectedFacilityId="facility-1"
          onFacilityChange={() => undefined}
          facilityTypes={facilityTypeOptions}
          selectedFacilityTypeId="ski_resort"
          onFacilityTypeChange={() => undefined}
          screens={screenEntries}
          activeScreenKey="facility-comparison"
          onSelectScreen={() => undefined}
          periodDays={7}
          onPeriodChange={() => undefined}
          content={null}
        />,
      );
      const alert = '<p role="alert"';
      expect(html.includes(alert)).toBe(shown);
      if (shown) {
        expect(html).toContain(
          "ログアウトできませんでした。時間をおいて再度お試しください。",
        );
      }
    },
  );

  it("AC-no-overlay-padding: the content never reserves bottom padding for the AI question panel, open or closed", () => {
    const html = renderToStaticMarkup(
      <HomeView
        user={{ id: "user-1", loginId: "login-1", displayName: "利用者" }}
        onLogout={() => undefined}
        logoutFailure={null}
        facilities={[]}
        selectedFacilityId=""
        onFacilityChange={() => undefined}
        facilityTypes={facilityTypeOptions}
        selectedFacilityTypeId="ski_resort"
        onFacilityTypeChange={() => undefined}
        screens={screenEntries}
        activeScreenKey="facility-comparison"
        onSelectScreen={() => undefined}
        periodDays={7}
        onPeriodChange={() => undefined}
        content={<p>本文</p>}
        aiQuestionPanel={<aside aria-label="AI に質問">質問の枠</aside>}
      />,
    );

    expect(html).not.toContain("pb-[40vh]");
    expect(html).not.toContain("sm:pb-[40vh]");
    expect(html).not.toContain("fixed bottom-0");
  });

  it("renders no current menu item while the landing screen is undetermined", () => {
    const html = renderToStaticMarkup(
      <HomeView
        user={{ id: "user-1", loginId: "login-1", displayName: "利用者" }}
        onLogout={() => undefined}
        logoutFailure={null}
        facilitiesError={null}
        salesRegistrationError={null}
        facilities={[]}
        selectedFacilityId=""
        onFacilityChange={() => undefined}
        facilityTypes={facilityTypeOptions}
        selectedFacilityTypeId="ski_resort"
        onFacilityTypeChange={() => undefined}
        screens={screenEntries}
        activeScreenKey={null}
        onSelectScreen={() => undefined}
        periodDays={7}
        onPeriodChange={() => undefined}
        content={<p>読み込み中</p>}
      />,
    );

    expect(html).not.toContain('aria-current="page"');
    expect(html).toContain("読み込み中");
  });

  it("marks the active screen as the current page", () => {
    const html = renderToStaticMarkup(
      <HomeView
        user={{ id: "user-1", loginId: "login-1", displayName: "利用者" }}
        onLogout={() => undefined}
        logoutFailure={null}
        facilities={[]}
        selectedFacilityId=""
        onFacilityChange={() => undefined}
        facilityTypes={facilityTypeOptions}
        selectedFacilityTypeId="ski_resort"
        onFacilityTypeChange={() => undefined}
        screens={screenEntries}
        activeScreenKey="facility-comparison"
        onSelectScreen={() => undefined}
        periodDays={7}
        onPeriodChange={() => undefined}
        content={null}
      />,
    );

    expect(html).toContain('aria-current="page"');
  });

  it("shows the facility list failure as an alert", () => {
    const html = renderToStaticMarkup(
      <HomeView
        user={{ id: "user-1", loginId: "login-1", displayName: "利用者" }}
        onLogout={() => undefined}
        logoutFailure={null}
        facilitiesError="登録済みの施設を読み込めませんでした"
        facilities={[]}
        selectedFacilityId=""
        onFacilityChange={() => undefined}
        facilityTypes={facilityTypeOptions}
        selectedFacilityTypeId="ski_resort"
        onFacilityTypeChange={() => undefined}
        screens={screenEntries}
        activeScreenKey="facility-comparison"
        onSelectScreen={() => undefined}
        periodDays={7}
        onPeriodChange={() => undefined}
        content={null}
      />,
    );

    expect(html).toContain('<p role="alert"');
    expect(html).toContain("登録済みの施設を読み込めませんでした");
  });

  it("shows the sales registration status failure as an alert", () => {
    const html = renderToStaticMarkup(
      <HomeView
        user={{ id: "user-1", loginId: "login-1", displayName: "利用者" }}
        onLogout={() => undefined}
        logoutFailure={null}
        salesRegistrationError="売上の登録状況を読み込めませんでした"
        facilities={[]}
        selectedFacilityId=""
        onFacilityChange={() => undefined}
        facilityTypes={facilityTypeOptions}
        selectedFacilityTypeId="ski_resort"
        onFacilityTypeChange={() => undefined}
        screens={screenEntries}
        activeScreenKey="facility-comparison"
        onSelectScreen={() => undefined}
        periodDays={7}
        onPeriodChange={() => undefined}
        content={null}
      />,
    );

    expect(html).toContain('<p role="alert"');
    expect(html).toContain("売上の登録状況を読み込めませんでした");
  });

  it("AC-menu-internal renders the mobile menu toggle without menu props", () => {
    const html = renderToStaticMarkup(
      <HomeView
        user={{ id: "user-1", loginId: "login-1", displayName: "利用者" }}
        onLogout={() => undefined}
        logoutFailure={null}
        facilities={[]}
        selectedFacilityId=""
        onFacilityChange={() => undefined}
        facilityTypes={facilityTypeOptions}
        selectedFacilityTypeId="ski_resort"
        onFacilityTypeChange={() => undefined}
        screens={screenEntries}
        activeScreenKey="facility-comparison"
        onSelectScreen={() => undefined}
        periodDays={7}
        onPeriodChange={() => undefined}
        content={null}
      />,
    );

    expect(
      html,
      "AC-menu-internal: HomeView renders the mobile menu toggle",
    ).toContain('aria-label="メニューを開く"');
  });
});
