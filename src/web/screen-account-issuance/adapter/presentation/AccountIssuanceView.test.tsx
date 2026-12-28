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
});
