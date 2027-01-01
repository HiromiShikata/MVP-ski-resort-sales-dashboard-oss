import { createRandomToken, hashToken } from "../token/secureToken";

export const LOGIN_CHALLENGE_LIFETIME_MS = 300000;
export const LOGIN_CHALLENGE_MAX_ATTEMPTS = 5;

export type LoginChallenge = {
  tokenHash: string;
  userId: string;
  attemptCount: number;
  createdAt: string;
  expiresAt: string;
};

export interface LoginChallengeStore {
  save(record: LoginChallenge): Promise<void>;
  findByTokenHash(tokenHash: string): Promise<LoginChallenge | null>;
  incrementAttemptCount(tokenHash: string): Promise<number>;
}

export async function issueLoginChallenge(input: {
  userId: string;
  now: Date;
}): Promise<{ token: string; record: LoginChallenge }> {
  const token = createRandomToken();
  return {
    token,
    record: {
      tokenHash: await hashToken(token),
      userId: input.userId,
      attemptCount: 0,
      createdAt: input.now.toISOString(),
      expiresAt: new Date(input.now.getTime() + LOGIN_CHALLENGE_LIFETIME_MS).toISOString(),
    },
  };
}

export function checkLoginChallenge(input: {
  record: LoginChallenge | null;
  now: Date;
}): { kind: "open" } | { kind: "token_invalid" } {
  if (
    input.record === null ||
    input.now.getTime() >= Date.parse(input.record.expiresAt) ||
    input.record.attemptCount >= LOGIN_CHALLENGE_MAX_ATTEMPTS
  ) {
    return { kind: "token_invalid" };
  }
  return { kind: "open" };
}

export function recordLoginChallengeFailure(input: {
  record: LoginChallenge;
}): LoginChallenge {
  return { ...input.record, attemptCount: input.record.attemptCount + 1 };
}
