import type { ReactNode } from "react";
import { App } from "../../../App";
import type { AuthUserView } from "../../../domain/auth-user";
import type { SessionState } from "../../domain/session-state";

export function RootView({
  session,
  renderLogin,
  renderHome,
}: {
  session: SessionState;
  renderLogin: () => ReactNode;
  renderHome: (user: AuthUserView) => ReactNode;
}) {
  return <App session={session} renderLogin={renderLogin} renderHome={renderHome} />;
}
