export interface EncryptedEnvelopeV1 {
  version: "v1";
  alg: "AES-256-GCM";
  iv: string; // base64url
  ciphertext: string; // base64url (includes GCM auth tag)
  aad: string; // base64url
}

export function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromBase64Url(b64: string): Uint8Array {
  const padded = b64.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export function generateSalt(length = 16): Uint8Array {
  const salt = new Uint8Array(length);
  crypto.getRandomValues(salt);
  return salt;
}

export function generateRecoveryKey(): string {
  const raw = new Uint8Array(32);
  crypto.getRandomValues(raw);
  return toBase64Url(raw);
}

/**
 * Derive a non-extractable AES-256-GCM key from a user passphrase or recovery key
 * using PBKDF2-SHA-256 (600,000 iterations).
 */
export async function deriveVaultKey(
  secret: string,
  salt: Uint8Array,
  iterations = 600_000
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt as BufferSource,
      iterations,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptJsonPayload(
  key: CryptoKey,
  data: unknown,
  aadContext = "cybersaathi:v1"
): Promise<EncryptedEnvelopeV1> {
  const enc = new TextEncoder();
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const aadBytes = enc.encode(aadContext);
  const plaintext = enc.encode(JSON.stringify(data));

  const cipherBuf = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
      additionalData: aadBytes,
      tagLength: 128,
    },
    key,
    plaintext
  );

  return {
    version: "v1",
    alg: "AES-256-GCM",
    iv: toBase64Url(iv),
    ciphertext: toBase64Url(new Uint8Array(cipherBuf)),
    aad: toBase64Url(aadBytes),
  };
}

export async function decryptJsonPayload<T = unknown>(
  key: CryptoKey,
  envelope: EncryptedEnvelopeV1
): Promise<T> {
  if (envelope.version !== "v1" || envelope.alg !== "AES-256-GCM") {
    throw new Error("Unsupported encryption envelope version or algorithm.");
  }
  const iv = fromBase64Url(envelope.iv);
  const ciphertext = fromBase64Url(envelope.ciphertext);
  const aad = fromBase64Url(envelope.aad);

  const plainBuf = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: iv as BufferSource,
      additionalData: aad as BufferSource,
      tagLength: 128,
    },
    key,
    ciphertext as BufferSource
  );

  const dec = new TextDecoder();
  return JSON.parse(dec.decode(plainBuf)) as T;
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes as BufferSource);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
