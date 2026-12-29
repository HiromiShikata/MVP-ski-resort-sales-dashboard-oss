import type { Env } from "../index";

export async function reportOperatorError(_error: unknown, _request: Request, _env: Env, _executionContext: ExecutionContext): Promise<void> { void [_error, _request, _env, _executionContext]; }
