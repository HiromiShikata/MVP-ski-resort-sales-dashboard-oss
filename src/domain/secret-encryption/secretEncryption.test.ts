import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret, importEncryptionKey } from "./secretEncryption";
const validKey = btoa(String.fromCharCode(...new Uint8Array(32)));
const otherKey = btoa(String.fromCharCode(...new Uint8Array(32).fill(1)));

describe("secret encryption", () => {
  it("imports exactly 32 bytes and rejects malformed or wrong lengths", async () => {
    expect((await importEncryptionKey(validKey)).kind).toBe("valid");
    expect(await importEncryptionKey(btoa("short"))).toEqual({ kind: "invalid_key_length" });
    expect(await importEncryptionKey("not-base64!")).toEqual({ kind: "invalid_key_length" });
  });
  it("encrypts with a fresh IV and decrypts the plaintext", async () => {
    const imported = await importEncryptionKey(validKey); if (imported.kind !== "valid") throw new Error("key setup failed");
    const first = await encryptSecret({ plainText: "秘密", key: imported.key }); const second = await encryptSecret({ plainText: "秘密", key: imported.key });
    expect(first).not.toBe(second); expect((await decryptSecret({ encrypted: first, key: imported.key }))).toEqual({ kind: "valid", plainText: "秘密" });
  });
  it("returns decryption_failed for wrong, altered, malformed, and too-short ciphertext", async () => {
    const imported = await importEncryptionKey(validKey); const wrong = await importEncryptionKey(otherKey); if (imported.kind !== "valid" || wrong.kind !== "valid") throw new Error("key setup failed");
    const encrypted = await encryptSecret({ plainText: "secret", key: imported.key }); const bytes = Uint8Array.from(atob(encrypted), character => character.charCodeAt(0)); bytes[bytes.length - 1] ^= 1;
    for (const input of [btoa(String.fromCharCode(...bytes)), "not-base64!", btoa("12345678901")]) expect(await decryptSecret({ encrypted: input, key: wrong.key })).toEqual({ kind: "decryption_failed" });
  });
});
