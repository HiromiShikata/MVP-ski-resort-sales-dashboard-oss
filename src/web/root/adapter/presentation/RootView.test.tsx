import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { SessionState } from "../../domain/session-state";
import { RootView } from "./RootView";

const loginSlot = "login-screen-slot";
const homeSlot = "home-screen-slot";

const cases: { name: string; session: SessionState; rendered: string[]; notRendered: string[] }[] = [
  { name: "checking", session: { kind: "checking" }, rendered: ["読み込み中"], notRendered: [loginSlot, homeSlot] },
  { name: "failed", session: { kind: "failed" }, rendered: ["通信に失敗しました"], notRendered: [loginSlot, homeSlot] },
  { name: "anonymous", session: { kind: "anonymous" }, rendered: [loginSlot], notRendered: [homeSlot] },
  {
    name: "authenticated",
    session: { kind: "authenticated", user: { id: "user-1", loginId: "login-1", displayName: "利用者" } },
    rendered: [homeSlot, "利用者"],
    notRendered: [loginSlot],
  },
];

describe("RootView", () => {
  it("renders the login slot when anonymous and the home slot when authenticated", () => {
    for (const testCase of cases) {
      const html = renderToStaticMarkup(
        <RootView
          session={testCase.session}
          renderLogin={() => <p>{loginSlot}</p>}
          renderHome={(user) => (
            <p>
              {homeSlot}
              {user.displayName}
            </p>
          )}
        />,
      );
      for (const text of testCase.rendered) {
        expect(html, testCase.name).toContain(text);
      }
      for (const text of testCase.notRendered) {
        expect(html, testCase.name).not.toContain(text);
      }
    }
  });
});
