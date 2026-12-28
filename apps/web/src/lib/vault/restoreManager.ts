import { decryptJsonPayload, deriveVaultKey } from "@/lib/crypto/vaultCrypto";
import {
  readVault, restoreVault,
} from "@/lib/storage/encryptedVaultDb";
import { validateBackupBundle } from "./backupValidator";
import {
  type EncryptedBackupBundle,
  type SavedVaultEntry,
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

const verified = new WeakMap<StagedRestorePreview, { revision: number; bundle: EncryptedBackupBundle }>();
export async function stageAndVerifyBackupRestore(
  bundle: EncryptedBackupBundle,
  credential: string,
  credentialType: "passphrase" | "recoveryKey",
  iterations = 600_000
): Promise<StagedRestorePreview> {
  bundle = structuredClone(bundle);
  const revision = typeof indexedDB === "undefined" ? -1 : (await readVault()).revision;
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

  const wrapKey = await deriveVaultKey(credentialType === "recoveryKey" ? credential.trim() : credential, fromB64(saltB64), iterations);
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
    if (entry.id !== rec.id) throw new Error("Mismatched backup record.");
    decryptedEntries.push(entry);
  }

  const preview = {
    bundle,
    recordCount: decryptedEntries.length,
    exportedAt: bundle.exportedAt,
    decryptedEntries,
  };
  verified.set(preview, { revision, bundle: structuredClone(bundle) });
  return preview;
}

/**
 * Crash-safe atomic swap using single IndexedDB transaction + rollback snapshot.
 */
export async function commitStagedRestore(preview: StagedRestorePreview): Promise<void> {
  const checked = verified.get(preview);
  if (!checked) throw new Error("Verify the backup again.");
  verified.delete(preview);
  await restoreVault(checked.revision, checked.bundle.meta, checked.bundle.records);
}
