import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SettingsView } from "./SettingsView";

describe("SettingsView", () => {
  it("keeps the settings heading and empty state when no settings exist", () => {
    const html = renderToStaticMarkup(<SettingsView view={{ status: "empty" } as never} />);
    expect(html).toContain("設定");
    expect(html).toContain("データがありません");
    expect(html).not.toContain("サンプル");
  });
});
