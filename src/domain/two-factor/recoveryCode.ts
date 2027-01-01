import { base32Encode } from "./totp";
import { hashToken } from "../token/secureToken";

export const RECOVERY_CODE_COUNT = 10;

export async function issueRecoveryCodes(): Promise<{
  plainCodes: string[];
  codeHashes: string[];
}> {
  const plainCodes = Array.from({ length: RECOVERY_CODE_COUNT }, () =>
    base32Encode(crypto.getRandomValues(new Uint8Array(10))),
  );
  return { plainCodes, codeHashes: await Promise.all(plainCodes.map(hashToken)) };
}

export async function verifyRecoveryCode(input: {
  code: string;
  stored: { codeHash: string; usedAt: string | null }[];
}): Promise<{ kind: "valid"; codeHash: string } | { kind: "invalid" }> {
  const codeHash = await hashToken(input.code.trim().toUpperCase());
  const match = input.stored.find(
    (entry) => entry.codeHash === codeHash && entry.usedAt === null,
  );
  return match ? { kind: "valid", codeHash } : { kind: "invalid" };
}
