import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { LoginFailure } from "../../domain/login-result";
import { LoginForm } from "./LoginForm";

const alertCases: { name: string; failure: LoginFailure | null; alertText: string | null }[] = [
  { name: "no failure", failure: null, alertText: null },
  {
    name: "communication failure",
    failure: "communication_failed",
    alertText: "通信に失敗しました。時間をおいて再度お試しください。",
  },
  {
    name: "invalid credentials",
    failure: "invalid_credentials",
    alertText: "IDまたはパスワードが正しくありません。",
  },
];

describe("LoginForm", () => {
  it.each(alertCases)("shows the alert for $name", (testCase) => {
    const html = renderToStaticMarkup(<LoginForm submitting={false} failure={testCase.failure} onSubmit={() => undefined} />);

    if (testCase.alertText === null) {
      expect(html).not.toContain('role="alert"');
    } else {
      expect(html).toContain('role="alert"');
      expect(html).toContain(testCase.alertText);
    }
  });
});
