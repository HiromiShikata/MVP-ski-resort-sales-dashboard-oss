export const MINIMUM_PASSWORD_LENGTH = 12;

export function validateNewPassword(
  password: string,
): { kind: "valid" } | { kind: "too_short" } {
  return Array.from(password).length >= MINIMUM_PASSWORD_LENGTH
    ? { kind: "valid" }
    : { kind: "too_short" };
}
