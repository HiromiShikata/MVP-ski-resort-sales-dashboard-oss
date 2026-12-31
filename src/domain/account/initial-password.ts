/** Letters and digits without look-alike characters (0, O, 1, l, I). */
export const issuedCharacterSet = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghjkmnpqrstuvwxyz", "23456789"].join("");
export const initialPasswordLength = 16;

/**
 * Builds an initial password from random bytes. Bytes at or above the largest multiple of the alphabet size are
 * rejected so every character is equally likely.
 */
export function generateInitialPassword(randomBytes: (length: number) => Uint8Array): string {
  const limit = Math.floor(256 / issuedCharacterSet.length) * issuedCharacterSet.length;
  let password = "";
  while (password.length < initialPasswordLength) {
    for (const byte of randomBytes(initialPasswordLength)) {
      if (byte < limit && password.length < initialPasswordLength) {
        password += issuedCharacterSet[byte % issuedCharacterSet.length];
      }
    }
  }
  return password;
}
