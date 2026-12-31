import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("App", () => {
  it("shows the communication failure text with the retry wording", () => {
    const html = renderToStaticMarkup(
      <App session={{ kind: "failed" }} renderLogin={() => null} renderHome={() => null} />,
    );
    expect(html).toContain("通信に失敗しました。時間をおいて再度お試しください。");
    expect(html).not.toContain("再度お開き");
  });
});
