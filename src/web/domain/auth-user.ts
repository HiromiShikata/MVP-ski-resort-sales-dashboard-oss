import type { Role } from "../../domain/auth/permission";
import type { ReleasableScreenKey } from "../../domain/screen-release/screen-release";
export type AuthUserView = { id: string; loginId: string; displayName: string; tenantId?: string | null; tenantName?: string | null; role?: Role; releasedScreens?: ReleasableScreenKey[]; registrationGuidanceReleased?: boolean };
