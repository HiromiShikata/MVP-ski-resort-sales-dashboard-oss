import type { Role } from "../../domain/auth/permission";
export type AuthUserView = { id: string; loginId: string; displayName: string; tenantId?: string | null; tenantName?: string | null; role?: Role };
