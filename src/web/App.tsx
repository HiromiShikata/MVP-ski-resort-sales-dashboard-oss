import type { ReactNode } from "react";
import type { AuthUserView } from "./domain/auth-user";
import type { SessionState } from "./root/domain/session-state";

export function App({
  session,
  renderLogin,
  renderHome,
}: {
  session: SessionState;
  renderLogin: () => ReactNode;
  renderHome: (user: AuthUserView) => ReactNode;
}) {
  if (session.kind === "checking") {
    return <main className="p-6 text-sm text-muted-foreground">読み込み中…</main>;
  }
  if (session.kind === "failed") {
    return <main className="p-6 text-sm text-red-600">通信に失敗しました。時間をおいて再度お試しください。</main>;
  }
  if (session.kind === "anonymous") {
    return renderLogin();
  }
  return renderHome(session.user);
}
