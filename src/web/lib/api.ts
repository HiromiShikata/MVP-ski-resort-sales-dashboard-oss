import { APP_BASE_PATH } from "../../shared/app-path";
import type { AuthUserView } from "../domain/auth-user";
import type { LoginResult } from "../login/domain/login-result";

export async function fetchCurrentUser(): Promise<AuthUserView | null> {
  const response = await fetch(`${APP_BASE_PATH}/api/auth/session`, { credentials: "same-origin" });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`session check failed: HTTP ${response.status}`);
  const body = (await response.json()) as { user: AuthUserView };
  return body.user;
}

export async function login(loginId: string, password: string): Promise<LoginResult> {
  const response = await fetch(`${APP_BASE_PATH}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ loginId, password }),
    credentials: "same-origin",
  });
  if (response.status === 401) return { kind: "invalid_credentials" };
  if (!response.ok) throw new Error(`login failed: HTTP ${response.status}`);
  const body = (await response.json()) as { user: AuthUserView };
  return { kind: "succeeded", user: body.user };
}

export async function logout(): Promise<void> {
  const response = await fetch(`${APP_BASE_PATH}/api/auth/logout`, { method: "POST", credentials: "same-origin" });
  if (!response.ok) throw new Error(`logout failed: HTTP ${response.status}`);
}
