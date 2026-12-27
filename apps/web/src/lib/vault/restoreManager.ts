import { decryptJsonPayload, deriveVaultKey } from "@/lib/crypto/vaultCrypto";
import {
  clearAllEncryptedRecords,
  listEncryptedRecords,
  saveEncryptedRecord,
  type EncryptedVaultRecord,
} from "@/lib/storage/encryptedVaultDb";
import { validateBackupBundle } from "./backupValidator";
import {
  loadVaultMeta,
  saveVaultMeta,
  type EncryptedBackupBundle,
  type SavedVaultEntry,
  type VaultMeta,
} from "./vaultService";

export interface StagedRestorePreview {
  bundle: EncryptedBackupBundle;
  recordCount: number;
  exportedAt: string;
  decryptedEntries: SavedVaultEntry[];
}

function fromB64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/**
 * Verify and stage an encrypted backup in memory WITHOUT modifying active IndexedDB.
 * Fails if validation fails, credential is wrong, or any record fails AES-256-GCM decryption.
 */
export async function stageAndVerifyBackupRestore(
  bundle: EncryptedBackupBundle,
  credential: string,
  credentialType: "passphrase" | "recoveryKey",
  iterations = 600_000
): Promise<StagedRestorePreview> {
  const validation = validateBackupBundle(bundle);
  if (!validation.valid) {
    throw new Error(validation.error || "Invalid backup bundle.");
  }

  const saltB64 =
    credentialType === "passphrase"
      ? bundle.meta.passphraseSaltB64
      : bundle.meta.recoverySaltB64;
  const wrappedEnvelope =
    credentialType === "passphrase"
      ? bundle.meta.passphraseWrappedMck
      : bundle.meta.recoveryWrappedMck;

  const wrapKey = await deriveVaultKey(credential.trim(), fromB64(saltB64), iterations);
  const unwrapped = await decryptJsonPayload<{ mck: string }>(wrapKey, wrappedEnvelope);
  const mckRaw = fromB64(unwrapped.mck);
  const masterKey = await crypto.subtle.importKey(
    "raw",
    mckRaw as BufferSource,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
  mckRaw.fill(0);

  const decryptedEntries: SavedVaultEntry[] = [];
  for (const rec of bundle.records) {
    const entry = await decryptJsonPayload<SavedVaultEntry>(masterKey, rec.envelope);
    decryptedEntries.push(entry);
  }

  return {
    bundle,
    recordCount: decryptedEntries.length,
    exportedAt: bundle.exportedAt,
    decryptedEntries,
  };
}

/**
 * Commit a verified staged restore with automatic rollback if any storage write fails.
 */
export async function commitStagedRestore(
  preview: StagedRestorePreview
): Promise<void> {
  const previousMeta: VaultMeta | null = await loadVaultMeta().catch(() => null);
  const previousRecords: EncryptedVaultRecord[] = await listEncryptedRecords().catch(() => []);

  try {
    await saveVaultMeta(preview.bundle.meta);
    await clearAllEncryptedRecords();
    for (const rec of preview.bundle.records) {
      await saveEncryptedRecord(rec);
    }
  } catch (err) {
    // Automatic rollback to preserve original vault data
    try {
      if (previousMeta) await saveVaultMeta(previousMeta);
      await clearAllEncryptedRecords();
      for (const oldRec of previousRecords) {
        await saveEncryptedRecord(oldRec);
      }
    } catch {
      // Best-effort rollback
    }
    throw err;
  }
}
