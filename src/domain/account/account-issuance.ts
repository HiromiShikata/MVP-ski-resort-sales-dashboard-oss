import { hashPassword } from "../auth/password";
import type { FacilityRepository } from "../facility/facility";

export const loginIdPattern = /^[A-Za-z0-9_-]{3,32}$/;
export const maxDisplayNameLength = 50;

export type AccountIssuanceInput = {
  tenantId: string;
  loginId: string;
  displayName: string;
  roleId: string;
  facilityIds: string[];
};

export type AccountIssuanceValidation = { kind: "valid"; input: AccountIssuanceInput } | { kind: "invalid"; errors: string[] };

export function validateAccountIssuanceInput(value: unknown): AccountIssuanceValidation {
  if (typeof value !== "object" || value === null) {
    return { kind: "invalid", errors: ["アカウントの情報は項目を指定して送ってください"] };
  }
  const fields = value as Record<string, unknown>;
  const errors: string[] = [];
  const tenantId = typeof fields.tenantId === "string" && fields.tenantId.trim() !== "" ? fields.tenantId : null;
  const loginId = typeof fields.loginId === "string" && loginIdPattern.test(fields.loginId) ? fields.loginId : null;
  if (loginId === null) errors.push("ログイン ID は英数字・_・- の3〜32文字で入力してください");
  const displayName = typeof fields.displayName === "string" ? fields.displayName.trim() : "";
  if (displayName === "" || [...displayName].length > maxDisplayNameLength) {
    errors.push(`氏名は1〜${maxDisplayNameLength}文字で入力してください`);
  }
  const roleId = typeof fields.roleId === "string" && fields.roleId.trim() !== "" ? fields.roleId : null;
  if (roleId === null) errors.push("ロールを指定してください");
  const facilityIds = Array.isArray(fields.facilityIds) && fields.facilityIds.every((id) => typeof id === "string" && id !== "")
    ? [...new Set(fields.facilityIds as string[])]
    : null;
  if (facilityIds === null) {
    errors.push("担当施設は施設 ID の配列で指定してください");
  }
  if (errors.length > 0 || loginId === null || roleId === null || facilityIds === null) return { kind: "invalid", errors };
  if (tenantId === null) errors.push("テナントを指定してください");
  if (errors.length > 0 || tenantId === null || loginId === null || roleId === null || facilityIds === null) return { kind: "invalid", errors };
  return { kind: "valid", input: { tenantId, loginId, displayName, roleId, facilityIds } };
}

export type IssuedAccount = {
  tenantId: string;
  id: string;
  loginId: string;
  displayName: string;
  roleId: string;
  facilityIds: string[];
  createdAtIso: string;
};

export interface AccountRepository {
  findByLoginId(loginId: string): Promise<{ id: string } | null>;
  /** Stores the user and its facility assignments together. */
  insert(account: IssuedAccount, passwordHash: string): Promise<void>;
}

export type IssueAccountOutcome =
  | { kind: "issued"; account: IssuedAccount; initialPassword: string }
  | { kind: "login_id_taken" }
  | { kind: "unregistered_facility"; facilityIds: string[] };

export type IssueAccountDependencies = {
  createId: () => string;
  createInitialPassword: () => string;
  nowIso: string;
};

export async function issueAccount(
  accounts: AccountRepository,
  facilities: FacilityRepository,
  input: AccountIssuanceInput,
  dependencies: IssueAccountDependencies,
): Promise<IssueAccountOutcome> {
  if (input.facilityIds.length > 0) {
    const registered = await facilities.findExistingIds(input.facilityIds);
    const unregistered = input.facilityIds.filter((id) => !registered.includes(id));
    if (unregistered.length > 0) return { kind: "unregistered_facility", facilityIds: unregistered };
  }
  if ((await accounts.findByLoginId(input.loginId)) !== null) return { kind: "login_id_taken" };
  const initialPassword = dependencies.createInitialPassword();
  const account: IssuedAccount = {
    id: dependencies.createId(),
    loginId: input.loginId,
    displayName: input.displayName,
    tenantId: input.tenantId,
    roleId: input.roleId,
    facilityIds: input.facilityIds,
    createdAtIso: dependencies.nowIso,
  };
  await accounts.insert(account, await hashPassword(initialPassword));
  return { kind: "issued", account, initialPassword };
}
