function fromBase64(encoded: string): Uint8Array {
  const binary = atob(encoded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

export async function importEncryptionKey(
  keyBase64: string,
): Promise<{ kind: "valid"; key: CryptoKey } | { kind: "invalid_key_length" }> {
  try {
    const bytes = fromBase64(keyBase64);
    if (bytes.length !== 32) {
      return { kind: "invalid_key_length" };
    }
    return {
      kind: "valid",
      key: await crypto.subtle.importKey(
        "raw",
        bytes,
        "AES-GCM",
        false,
        ["encrypt", "decrypt"],
      ),
    };
  } catch {
    return { kind: "invalid_key_length" };
  }
}

export async function encryptSecret(input: {
  plainText: string;
  key: CryptoKey;
}): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      input.key,
      new TextEncoder().encode(input.plainText),
    ),
  );
  const output = new Uint8Array(iv.length + ciphertext.length);
  output.set(iv);
  output.set(ciphertext, iv.length);
  return toBase64(output);
}

export async function decryptSecret(input: {
  encrypted: string;
  key: CryptoKey;
}): Promise<{ kind: "valid"; plainText: string } | { kind: "decryption_failed" }> {
  try {
    const bytes = fromBase64(input.encrypted);
    if (bytes.length < 12) {
      return { kind: "decryption_failed" };
    }
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes.slice(0, 12) },
      input.key,
      bytes.slice(12),
    );
    return {
      kind: "valid",
      plainText: new TextDecoder().decode(plain),
    };
  } catch {
    return { kind: "decryption_failed" };
  }
}
