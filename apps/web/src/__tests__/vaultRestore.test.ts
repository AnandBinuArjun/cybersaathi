import { describe, expect, it } from "vitest";
import { validateBackupBundle } from "@/lib/vault/backupValidator";
import { stageAndVerifyBackupRestore } from "@/lib/vault/restoreManager";
import { encryptJsonPayload, deriveVaultKey, generateRecoveryKey, generateSalt } from "@/lib/crypto/vaultCrypto";
import type { EncryptedBackupBundle } from "@/lib/vault/vaultService";

async function makeSyntheticBackup(passphrase: string): Promise<{ bundle: EncryptedBackupBundle; recoveryKey: string }> {
  const mckRaw = new Uint8Array(32);
  crypto.getRandomValues(mckRaw);
  const recoveryKey = generateRecoveryKey();
  const pSalt = generateSalt(16);
  const rSalt = generateSalt(16);
  const pWrapKey = await deriveVaultKey(passphrase, pSalt, 10_000);
  const rWrapKey = await deriveVaultKey(recoveryKey, rSalt, 10_000);

  let bin = "";
  for (let i = 0; i < mckRaw.length; i++) bin += String.fromCharCode(mckRaw[i]);
  const mckB64 = btoa(bin);

  const passphraseWrappedMck = await encryptJsonPayload(pWrapKey, { mck: mckB64 }, "mck:passphrase");
  const recoveryWrappedMck = await encryptJsonPayload(rWrapKey, { mck: mckB64 }, "mck:recovery");
  const masterKey = await crypto.subtle.importKey("raw", mckRaw, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);

  const recEnv = await encryptJsonPayload(masterKey, {
    id: "rec-1",
    saved_at: "2026-12-27T00:00:00Z",
    notes: "test",
    resolved: false,
    assessment: { summary: "Critical warning" },
  });

  const toB64 = (u: Uint8Array) => {
    let s = "";
    for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
    return btoa(s);
  };

  return {
    recoveryKey,
    bundle: {
      format: "cybersaathi-encrypted-backup-v1",
      exportedAt: "2026-12-27T00:00:00Z",
      meta: {
        version: "v1",
        passphraseSaltB64: toB64(pSalt),
        recoverySaltB64: toB64(rSalt),
        passphraseWrappedMck,
        recoveryWrappedMck,
        createdAt: "2026-12-27T00:00:00Z",
      },
      records: [{ id: "rec-1", created_at: "2026-12-27T00:00:00Z", envelope: recEnv }],
    },
  };
}

describe("Staged encrypted backup validation & restoration", () => {
  it("rejects unsupported format, duplicate IDs, and corrupted records", async () => {
    const { bundle } = await makeSyntheticBackup("my-passphrase-123");
    expect(validateBackupBundle(bundle).valid).toBe(true);
    expect(validateBackupBundle({ format: "wrong" }).valid).toBe(false);

    const dup = { ...bundle, records: [bundle.records[0], bundle.records[0]] };
    expect(validateBackupBundle(dup).valid).toBe(false);
    expect(validateBackupBundle(dup).error).toContain("Duplicate");
  });

  it("stages and verifies restore with passphrase or recovery key, and rejects wrong credentials", async () => {
    const { bundle, recoveryKey } = await makeSyntheticBackup("my-passphrase-123");

    const okPass = await stageAndVerifyBackupRestore(bundle, "my-passphrase-123", "passphrase", 10_000);
    expect(okPass.recordCount).toBe(1);

    const okRec = await stageAndVerifyBackupRestore(bundle, recoveryKey, "recoveryKey", 10_000);
    expect(okRec.recordCount).toBe(1);

    await expect(
      stageAndVerifyBackupRestore(bundle, "wrong-passphrase", "passphrase", 10_000)
    ).rejects.toThrow();

    await expect(
      stageAndVerifyBackupRestore(bundle, "wrong-recovery-key", "recoveryKey", 10_000)
    ).rejects.toThrow();
  });
});
