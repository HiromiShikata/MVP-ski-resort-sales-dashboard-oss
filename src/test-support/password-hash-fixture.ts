const ALGORITHM = "pbkdf2-sha256";
const FIXTURE_ITERATIONS = 1;
const FIXTURE_SALT = Uint8Array.from({ length: 16 }, (_, index) => index + 1);
const KEY_BYTES = 32;

export async function createLowIterationPasswordHash(plainPassword: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(plainPassword), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: FIXTURE_SALT, iterations: FIXTURE_ITERATIONS }, key, KEY_BYTES * 8);
  return [ALGORITHM, String(FIXTURE_ITERATIONS), toBase64(FIXTURE_SALT), toBase64(new Uint8Array(bits))].join("$");
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
