export type SignUpValidationError = "invalid_email" | "invalid_organization_name" | "invalid_display_name" | "password_too_short";
export interface SignUpInput { email: string; organizationName: string; displayName: string; password: string }

export function validateSignUpInput(input: SignUpInput): { valid: true } | { valid: false; errors: SignUpValidationError[] } {
  const errors: SignUpValidationError[] = [];
  const emailParts = input.email.split("@");
  if (input.email.length > 254 || emailParts.length !== 2 || emailParts[0] === "" || emailParts[1] === "" || !emailParts[1].includes(".") || /\s/.test(input.email)) errors.push("invalid_email");
  if (input.organizationName.trim() === "") errors.push("invalid_organization_name");
  if (input.displayName.trim() === "") errors.push("invalid_display_name");
  if (input.password.length < 12) errors.push("password_too_short");
  return errors.length === 0 ? { valid: true } : { valid: false, errors };
}

export interface SignUpRequest {
  id: string; email: string; organizationName: string; displayName: string; passwordHash: string; tokenHash: string;
  createdAt: string; expiresAt: string; verifiedAt: string | null;
}
export const SIGN_UP_EXPIRY_HOURS = 24;

export function createSignUpRequest(input: { id: string; email: string; organizationName: string; displayName: string; passwordHash: string; tokenHash: string; now: Date }): SignUpRequest {
  const createdAt = input.now.toISOString();
  return { id: input.id, email: input.email, organizationName: input.organizationName, displayName: input.displayName, passwordHash: input.passwordHash, tokenHash: input.tokenHash, createdAt, expiresAt: new Date(input.now.getTime() + SIGN_UP_EXPIRY_HOURS * 60 * 60 * 1000).toISOString(), verifiedAt: null };
}

export type SignUpVerificationOutcome = "verified" | "token_invalid";
export function decideSignUpVerification(input: { request: SignUpRequest | null; now: Date }): SignUpVerificationOutcome {
  if (input.request === null || input.request.verifiedAt !== null || input.now.getTime() >= Date.parse(input.request.expiresAt)) return "token_invalid";
  return "verified";
}

export interface SignUpRequestStore {
  findByTokenHash(tokenHash: string): Promise<SignUpRequest | null>;
  save(request: SignUpRequest): Promise<void>;
}
