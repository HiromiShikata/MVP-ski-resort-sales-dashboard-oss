import { createRandomToken, hashToken } from "../token/secureToken";

export const PASSWORD_RESET_TOKEN_LIFETIME_MS = 3600000;

export type PasswordResetToken = {
  tokenHash: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
  usedAt: string | null;
};

export interface PasswordResetTokenStore {
  save(record: PasswordResetToken): Promise<void>;
  findByTokenHash(tokenHash: string): Promise<PasswordResetToken | null>;
  markUsed(input: { tokenHash: string; usedAt: string }): Promise<boolean>;
}

export async function issuePasswordResetToken(input: {
  userId: string;
  now: Date;
}): Promise<{ token: string; record: PasswordResetToken }> {
  const token = createRandomToken();
  const record = {
    tokenHash: await hashToken(token),
    userId: input.userId,
    createdAt: input.now.toISOString(),
    expiresAt: new Date(input.now.getTime() + PASSWORD_RESET_TOKEN_LIFETIME_MS).toISOString(),
    usedAt: null,
  };
  return { token, record };
}

export function checkPasswordResetToken(input: {
  record: PasswordResetToken | null;
  now: Date;
}): { kind: "valid" } | { kind: "token_invalid" } {
  if (
    input.record === null ||
    input.record.usedAt !== null ||
    input.now.getTime() >= Date.parse(input.record.expiresAt)
  ) {
    return { kind: "token_invalid" };
  }
  return { kind: "valid" };
}

export function markPasswordResetTokenUsed(input: {
  record: PasswordResetToken;
  now: Date;
}): PasswordResetToken {
  return { ...input.record, usedAt: input.now.toISOString() };
}
