import { D1AuthSessionStore } from "../../adapter/d1/D1AuthSessionStore";
import type { AuthUser } from "../../domain/auth/login";
import { hashSessionToken } from "../../domain/auth/session-token";
import { SESSION_COOKIE_NAME } from "../api";

export async function findAuthenticatedUser(request: Request, database: D1Database, nowMs: number, superAdminLoginId = ""): Promise<AuthUser | null> {
  const token = readCookie(request, SESSION_COOKIE_NAME);
  if (token === null) return null;
  return new D1AuthSessionStore(database, superAdminLoginId).findUserBySessionTokenHash(await hashSessionToken(token), new Date(nowMs).toISOString());
}

function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("Cookie");
  if (header === null) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name && rest.length > 0) return rest.join("=");
  }
  return null;
}
