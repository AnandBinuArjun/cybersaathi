import {
  decryptJsonPayload,
  deriveVaultKey,
  encryptJsonPayload,
  generateRecoveryKey,
  generateSalt,
  type EncryptedEnvelopeV1,
} from "@/lib/crypto/vaultCrypto";
import {
  clearAllEncryptedRecords,
  deleteEncryptedRecord,
  listEncryptedRecords,
  saveEncryptedRecord,
  type EncryptedVaultRecord,
} from "@/lib/storage/encryptedVaultDb";
import type { AssessmentResponse } from "@/lib/types";

export type VaultStatus =
  | "NOT_INITIALISED"
  | "LOCKED"
  | "UNLOCKED"
  | "RECOVERY_REQUIRED"
  | "ERROR";

export type AutoLockSeconds = 0 | 60 | 300 | 900;

export interface SavedVaultEntry {
  id: string;
  saved_at: string;
  assessment: AssessmentResponse;
  notes: string;
  resolved: boolean;
}

export interface VaultMeta {
  version: "v1";
  passphraseSaltB64: string;
  recoverySaltB64: string;
  passphraseWrappedMck: EncryptedEnvelopeV1;
  recoveryWrappedMck: EncryptedEnvelopeV1;
  createdAt: string;
}

export interface EncryptedBackupBundle {
  format: "cybersaathi-encrypted-backup-v1";
  exportedAt: string;
  meta: VaultMeta;
  records: EncryptedVaultRecord[];
}

const META_DB = "cs_vault_meta_db";
const META_STORE = "meta";
const META_KEY = "primary";

function toB64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function fromB64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function openMetaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(META_DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(META_STORE)) {
        req.result.createObjectStore(META_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadVaultMeta(): Promise<VaultMeta | null> {
  const db = await openMetaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(META_STORE, "readonly");
    const req = tx.objectStore(META_STORE).get(META_KEY);
    req.onsuccess = () => resolve((req.result as VaultMeta) || null);
    req.onerror = () => reject(req.error);
  });
}

export async function saveVaultMeta(meta: VaultMeta): Promise<void> {
  const db = await openMetaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(META_STORE, "readwrite");
    tx.objectStore(META_STORE).put(meta, META_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function importMasterKey(rawMckBytes: Uint8Array): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    rawMckBytes as BufferSource,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

/**
 * Create a new E2EE vault using envelope encryption:
 * - Generates a random 256-bit Master Content Key (MCK)
 * - Wraps MCK with PBKDF2(passphrase)
 * - Wraps the SAME MCK with PBKDF2(recoveryKey)
 */
export async function createVaultWithPassphrase(
  passphrase: string,
  iterations = 600_000,
  allowOverwrite = false
): Promise<{ masterKey: CryptoKey; recoveryKey: string; meta: VaultMeta }> {
  const existingMeta = await loadVaultMeta().catch(() => null);
  if (existingMeta && !allowOverwrite) {
    const existingRecords = await listEncryptedRecords().catch(() => []);
    if (existingRecords.length > 0) {
      throw new Error(
        "An encrypted vault with saved records already exists. Export or delete it before creating a new vault."
      );
    }
  }
  const mckRaw = new Uint8Array(32);
  crypto.getRandomValues(mckRaw);
  const recoveryKey = generateRecoveryKey();

  const pSalt = generateSalt(16);
  const rSalt = generateSalt(16);

  const pWrapKey = await deriveVaultKey(passphrase, pSalt, iterations);
  const rWrapKey = await deriveVaultKey(recoveryKey, rSalt, iterations);

  const mckB64 = toB64(mckRaw);
  const passphraseWrappedMck = await encryptJsonPayload(pWrapKey, { mck: mckB64 }, "mck:passphrase");
  const recoveryWrappedMck = await encryptJsonPayload(rWrapKey, { mck: mckB64 }, "mck:recovery");

  const meta: VaultMeta = {
    version: "v1",
    passphraseSaltB64: toB64(pSalt),
    recoverySaltB64: toB64(rSalt),
    passphraseWrappedMck,
    recoveryWrappedMck,
    createdAt: new Date().toISOString(),
  };

  await saveVaultMeta(meta);
  const masterKey = await importMasterKey(mckRaw);
  mckRaw.fill(0);
  return { masterKey, recoveryKey, meta };
}

export async function unlockVaultWithPassphrase(
  passphrase: string,
  iterations = 600_000
): Promise<CryptoKey> {
  const meta = await loadVaultMeta();
  if (!meta) throw new Error("Vault is not initialised.");
  const pWrapKey = await deriveVaultKey(passphrase, fromB64(meta.passphraseSaltB64), iterations);
  const unwrapped = await decryptJsonPayload<{ mck: string }>(pWrapKey, meta.passphraseWrappedMck);
  const mckRaw = fromB64(unwrapped.mck);
  const masterKey = await importMasterKey(mckRaw);
  mckRaw.fill(0);
  return masterKey;
}

export async function recoverVaultWithRecoveryKey(
  recoveryKey: string,
  newPassphrase: string,
  iterations = 600_000
): Promise<{ masterKey: CryptoKey; meta: VaultMeta }> {
  const meta = await loadVaultMeta();
  if (!meta) throw new Error("Vault metadata not found. Import an encrypted backup first.");
  const rWrapKey = await deriveVaultKey(recoveryKey.trim(), fromB64(meta.recoverySaltB64), iterations);
  const unwrapped = await decryptJsonPayload<{ mck: string }>(rWrapKey, meta.recoveryWrappedMck);
  const mckRaw = fromB64(unwrapped.mck);

  const newPSalt = generateSalt(16);
  const newPWrapKey = await deriveVaultKey(newPassphrase, newPSalt, iterations);
  const passphraseWrappedMck = await encryptJsonPayload(
    newPWrapKey,
    { mck: unwrapped.mck },
    "mck:passphrase"
  );

  const updatedMeta: VaultMeta = {
    ...meta,
    passphraseSaltB64: toB64(newPSalt),
    passphraseWrappedMck,
  };
  await saveVaultMeta(updatedMeta);
  const masterKey = await importMasterKey(mckRaw);
  mckRaw.fill(0);
  return { masterKey, meta: updatedMeta };
}

export async function saveAssessmentToVault(
  masterKey: CryptoKey,
  assessment: AssessmentResponse,
  notes = ""
): Promise<SavedVaultEntry> {
  const entry: SavedVaultEntry = {
    id: assessment.assessment_id,
    saved_at: new Date().toISOString(),
    assessment,
    notes,
    resolved: false,
  };
  const envelope = await encryptJsonPayload(masterKey, entry, `record:${entry.id}`);
  await saveEncryptedRecord({ id: entry.id, created_at: entry.saved_at, envelope });
  return entry;
}

export async function updateVaultEntry(
  masterKey: CryptoKey,
  entry: SavedVaultEntry
): Promise<void> {
  const envelope = await encryptJsonPayload(masterKey, entry, `record:${entry.id}`);
  await saveEncryptedRecord({ id: entry.id, created_at: entry.saved_at, envelope });
}

export async function loadAndDecryptVaultEntries(
  masterKey: CryptoKey
): Promise<SavedVaultEntry[]> {
  const encrypted = await listEncryptedRecords();
  const decrypted: SavedVaultEntry[] = [];
  for (const rec of encrypted) {
    const item = await decryptJsonPayload<SavedVaultEntry>(masterKey, rec.envelope);
    decrypted.push(item);
  }
  decrypted.sort((a, b) => b.saved_at.localeCompare(a.saved_at));
  return decrypted;
}

export async function removeVaultEntry(id: string): Promise<void> {
  await deleteEncryptedRecord(id);
}

export async function wipeAllVaultEntries(): Promise<void> {
  await clearAllEncryptedRecords();
}

export async function exportEncryptedBackup(): Promise<EncryptedBackupBundle> {
  const meta = await loadVaultMeta();
  if (!meta) throw new Error("No vault exists to export.");
  const records = await listEncryptedRecords();
  return {
    format: "cybersaathi-encrypted-backup-v1",
    exportedAt: new Date().toISOString(),
    meta,
    records,
  };
}

export async function importEncryptedBackup(bundle: EncryptedBackupBundle): Promise<void> {
  if (bundle.format !== "cybersaathi-encrypted-backup-v1" || !bundle.meta?.passphraseWrappedMck) {
    throw new Error("Invalid CyberSaathi encrypted backup file.");
  }
  await saveVaultMeta(bundle.meta);
  await clearAllEncryptedRecords();
  for (const rec of bundle.records) {
    await saveEncryptedRecord(rec);
  }
}
