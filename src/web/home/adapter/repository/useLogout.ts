import { useState } from "react";
import { logout } from "../../../lib/api";
import type { LogoutFailure } from "../../domain/logout-failure";

export function useLogout(onLoggedOut: () => void) {
  const [failure, setFailure] = useState<LogoutFailure | null>(null);

  async function submitLogout() {
    setFailure(null);
    try {
      await logout();
    } catch {
      setFailure("communication_failed");
      return;
    }
    onLoggedOut();
  }

  return { logout: submitLogout, failure };
}
