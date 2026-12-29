import type { Env } from "../index";

export async function recordAuditLog(_request: Request, _env: Env, _path: string, _status: number, _executionContext: ExecutionContext): Promise<void> { void [_request, _env, _path, _status, _executionContext]; }
