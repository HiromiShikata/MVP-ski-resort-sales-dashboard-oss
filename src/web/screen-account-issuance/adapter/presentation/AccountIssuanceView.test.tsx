import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AccountIssuanceView } from "./AccountIssuanceView";

describe("AccountIssuanceView", () => {
  it("renders account issuance controls and the consent purpose", () => {
    const html = renderToStaticMarkup(<AccountIssuanceView view={{ status: "empty" } as never} />);
    for (const label of ["アカウント発行", "ログインID", "氏名", "ロール", "施設", "ログインと権限管理のため", "同意", "発行", "CSV"]) {
      expect(html).toContain(label);
    }
  });

  it("shows every issued account and copy buttons", () => {
    const html = renderToStaticMarkup(
      <AccountIssuanceView
        registrationGuidanceReleased={true}
        issued={[
          { loginId: "alice", initialPassword: "alice-password" },
          { loginId: "bob", initialPassword: "bob-password" },
        ]}
        clearIssued={() => undefined}
      />,
    );

    for (const value of ["ログインID", "初期パスワード", "alice", "alice-password", "bob", "bob-password", "aliceの初期パスワードをコピー", "bobの初期パスワードをコピー", "すべてコピー", "閉じる"]) {
      expect(html).toContain(value);
    }
  });

  it.each([
    { registrationGuidanceReleased: false, table: false },
    { registrationGuidanceReleased: true, table: true },
  ])("renders the issued-password display in the switch=$registrationGuidanceReleased state", ({ registrationGuidanceReleased, table }) => {
    const html = renderToStaticMarkup(
      <AccountIssuanceView
        registrationGuidanceReleased={registrationGuidanceReleased}
        issued={[{ loginId: "alice", initialPassword: "alice-password" }, { loginId: "bob", initialPassword: "bob-password" }]}
        clearIssued={() => undefined}
      />,
    );
    expect(html.includes("<table")).toBe(table);
    expect(html).toContain("alice-password");
    expect(html.includes("bob-password")).toBe(registrationGuidanceReleased);
  });
});
