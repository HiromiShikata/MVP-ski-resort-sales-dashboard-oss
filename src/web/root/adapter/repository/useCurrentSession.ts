import { useEffect, useState } from "react";
import type { AuthUserView } from "../../../domain/auth-user";
import { fetchCurrentUser } from "../../../lib/api";
import type { SessionState } from "../../domain/session-state";

export function useCurrentSession() {
  const [session, setSession] = useState<SessionState>({ kind: "checking" });

  useEffect(() => {
    fetchCurrentUser()
      .then((user) => setSession(user === null ? { kind: "anonymous" } : { kind: "authenticated", user }))
      .catch(() => setSession({ kind: "failed" }));
  }, []);

  return {
    session,
    markAuthenticated: (user: AuthUserView) => setSession({ kind: "authenticated", user }),
    markAnonymous: () => setSession({ kind: "anonymous" }),
  };
}
