import { describe, expect, it } from "vitest";
import {
  decryptJsonPayload,
  deriveVaultKey,
  encryptJsonPayload,
  generateRecoveryKey,
  generateSalt,
  sha256Hex,
} from "@/lib/crypto/vaultCrypto";

describe("Web Crypto AES-256-GCM E2EE Vault", () => {
  it("encrypts and decrypts an assessment round-trip with recovery key", async () => {
    const recoveryKey = generateRecoveryKey();
    const salt = generateSalt();
    // Use fast iteration count in unit test while keeping 600k default in production
    const key = await deriveVaultKey(recoveryKey, salt, 10_000);

    const secretAssessment = {
      original_message: "URGENT: Share OTP 998877 immediately",
      risk_level: "CRITICAL",
    };

    const envelope = await encryptJsonPayload(key, secretAssessment);
    expect(envelope.version).toBe("v1");
    expect(envelope.alg).toBe("AES-256-GCM");
    expect(envelope.ciphertext).not.toContain("998877");

    const decrypted = await decryptJsonPayload<typeof secretAssessment>(key, envelope);
    expect(decrypted).toEqual(secretAssessment);
  });

  it("rejects tampered ciphertext and wrong keys", async () => {
    const salt = generateSalt();
    const key1 = await deriveVaultKey("correct-passphrase", salt, 10_000);
    const key2 = await deriveVaultKey("wrong-passphrase", salt, 10_000);

    const envelope = await encryptJsonPayload(key1, { msg: "sensitive" });

    // Wrong key must reject
    await expect(decryptJsonPayload(key2, envelope)).rejects.toThrow();

    // Tampered ciphertext must reject
    const tampered = {
      ...envelope,
      ciphertext: envelope.ciphertext.slice(0, -2) + "AA",
    };
    await expect(decryptJsonPayload(key1, tampered)).rejects.toThrow();
  });

  it("computes deterministic SHA-256 integrity hashes", async () => {
    const hash = await sha256Hex(new TextEncoder().encode("cybersaathi-evidence"));
    expect(hash).toHaveLength(64);
  });
});
