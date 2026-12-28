import type { AuthUserView } from "../../domain/auth-user";

export type LoginResult = { kind: "succeeded"; user: AuthUserView } | { kind: "invalid_credentials" };

export type LoginFailure = "invalid_credentials" | "communication_failed";
