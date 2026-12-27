import type { EncryptedBackupBundle } from "./vaultService";

export const MAX_BACKUP_BYTES = 10 * 1024 * 1024; // 10 MB

export interface BackupValidationResult {
  valid: boolean;
  error?: string;
  recordCount: number;
}

export function validateBackupBundle(
  raw: unknown,
  byteLength?: number
): BackupValidationResult {
  if (byteLength !== undefined && byteLength > MAX_BACKUP_BYTES) {
    return { valid: false, error: "Backup file exceeds 10 MB size limit.", recordCount: 0 };
  }
  if (!raw || typeof raw !== "object") {
    return { valid: false, error: "Backup file is not a valid JSON object.", recordCount: 0 };
  }

  const b = raw as Partial<EncryptedBackupBundle>;
  if (b.format !== "cybersaathi-encrypted-backup-v1") {
    return { valid: false, error: "Unsupported backup format or version.", recordCount: 0 };
  }
  if (
    !b.meta ||
    b.meta.version !== "v1" ||
    !b.meta.passphraseSaltB64 ||
    !b.meta.recoverySaltB64 ||
    !b.meta.passphraseWrappedMck?.ciphertext ||
    !b.meta.recoveryWrappedMck?.ciphertext
  ) {
    return { valid: false, error: "Backup is missing required vault key metadata.", recordCount: 0 };
  }
  if (!Array.isArray(b.records)) {
    return { valid: false, error: "Backup records list is missing or malformed.", recordCount: 0 };
  }

  const seenIds = new Set<string>();
  for (const rec of b.records) {
    if (!rec || typeof rec.id !== "string" || !rec.id) {
      return { valid: false, error: "Backup contains a record with a missing ID.", recordCount: 0 };
    }
    if (seenIds.has(rec.id)) {
      return { valid: false, error: `Duplicate record identifier detected: ${rec.id}`, recordCount: 0 };
    }
    seenIds.add(rec.id);

    const env = rec.envelope;
    if (
      !env ||
      env.version !== "v1" ||
      env.alg !== "AES-256-GCM" ||
      !env.iv ||
      !env.ciphertext ||
      !env.aad
    ) {
      return { valid: false, error: `Record ${rec.id} has an invalid encryption envelope.`, recordCount: 0 };
    }
  }

  return { valid: true, recordCount: b.records.length };
}
