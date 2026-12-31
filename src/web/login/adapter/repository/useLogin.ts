import { useState } from "react";
import type { AuthUserView } from "../../../domain/auth-user";
import { login } from "../../../lib/api";
import type { LoginFailure } from "../../domain/login-result";

export function useLogin(onLoggedIn: (user: AuthUserView) => void) {
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<LoginFailure | null>(null);

  async function submit(loginId: string, password: string) {
    setSubmitting(true);
    setFailure(null);
    try {
      const result = await login(loginId, password);
      if (result.kind === "succeeded") {
        onLoggedIn(result.user);
      } else {
        setFailure("invalid_credentials");
      }
    } catch {
      setFailure("communication_failed");
    } finally {
      setSubmitting(false);
    }
  }

  return { submit, submitting, failure };
}
