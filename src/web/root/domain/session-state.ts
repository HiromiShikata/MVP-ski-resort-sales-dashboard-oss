import type { AuthUserView } from "../../domain/auth-user";

export type SessionState = { kind: "checking" } | { kind: "anonymous" } | { kind: "authenticated"; user: AuthUserView } | { kind: "failed" };
