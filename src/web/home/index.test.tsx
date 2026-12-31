import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HomePage } from "./index";

describe("HomePage", () => {
  it("does not render a facility before GET /api/facilities returns data", () => {
    const html = renderToStaticMarkup(
      <HomePage user={{ id: "user-1", loginId: "login-1", displayName: "利用者" }} onLoggedOut={() => undefined} />,
    );
    expect(html).toContain("施設を選択");
    expect(html).not.toContain("北の森");
  });

  it("shows the no-permission message and no screen link to a user with no tenant or role", () => {
    const html = renderToStaticMarkup(
      <HomePage user={{ id: "user-2", loginId: "other-user", displayName: "その他" }} onLoggedOut={() => undefined} />,
    );
    expect(html).toContain("権限がありません");
    expect(html).not.toContain("施設の比較");
    expect(html).not.toContain("売上の登録");
  });
});
