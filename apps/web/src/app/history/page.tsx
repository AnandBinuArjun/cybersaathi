"use client";

import { useTranslations } from "next-intl";
import { previousVault } from "@/lib/storage/encryptedVaultDb";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  Lock,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { useVault } from "@/lib/vault/VaultProvider";
import type { EncryptedBackupBundle } from "@/lib/vault/vaultService";
import { MAX_BACKUP_BYTES, validateBackupBundle } from "@/lib/vault/backupValidator";
import {
  commitStagedRestore,
  stageAndVerifyBackupRestore,
  type StagedRestorePreview,
} from "@/lib/vault/restoreManager";

export default function EncryptedHistoryPage() {
  const {
    status,
    entries,
    lockVault,
    updateEntry,
    deleteEntry,
    deleteAllEntries,
    exportBackup,
    refreshVaultFromStorage,
  } = useVault();

  const t = useTranslations("backup");
  const [query, setQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [pendingBundle, setPendingBundle] = useState<EncryptedBackupBundle | null>(null);
  const [restoreCred, setRestoreCred] = useState("");
  const [restoreCredType, setRestoreCredType] = useState<"passphrase" | "recoveryKey">("passphrase");
  const [stagedPreview, setStagedPreview] = useState<StagedRestorePreview | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (riskFilter !== "ALL" && e.assessment.risk_level !== riskFilter) return false;
      if (typeFilter !== "ALL" && e.assessment.input_type !== typeFilter) return false;
      if (!q) return true;
      return (
        e.assessment.summary.toLowerCase().includes(q) ||
        e.assessment.category.toLowerCase().includes(q) ||
        (e.assessment.redacted_preview || "").toLowerCase().includes(q) ||
        e.notes.toLowerCase().includes(q)
      );
    });
  }, [entries, query, riskFilter, typeFilter]);

  const handleExport = async () => {
    const bundle = await exportBackup();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cybersaathi-encrypted-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg("Exported encrypted backup. All records remain AES-256-GCM encrypted.");
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoreError(null);
    setStatusMsg(null);
    setStagedPreview(null);
    setPendingBundle(null);
    setRestoreCred("");
    e.target.value = "";
    if (file.size > MAX_BACKUP_BYTES) {
      setRestoreError(validateBackupBundle(null, file.size).error ?? null);
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as EncryptedBackupBundle;
      const check = validateBackupBundle(parsed, file.size);
      if (!check.valid) {
        setRestoreError(check.error || "Invalid backup file.");
        return;
      }
      setPendingBundle(parsed);
      setStatusMsg(`Backup validated (${check.recordCount} encrypted records). Verify credentials before restoring.`);
    } catch {
      setRestoreError("Could not parse backup JSON file.");
    }
  };

  const undoRestore = async () => {
    setStatusMsg(null);
    setRestoreError(null);
    setPendingBundle(null);
    setRestoreCred("");
    setStagedPreview(null);
    try {
      const saved = await previousVault();
      if (!saved) return setRestoreError(t("missing"));
      setPendingBundle({
        format: "cybersaathi-encrypted-backup-v1",
        exportedAt: saved.updatedAt,
        meta: saved.meta,
        records: saved.records,
      });
      setStatusMsg(t("verify"));
    } catch {
      setRestoreError(t("unavailable"));
    }
  };

  const handleVerifyBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingBundle) return;
    setRestoreError(null);
    try {
      const preview = await stageAndVerifyBackupRestore(pendingBundle, restoreCred, restoreCredType);
      setRestoreCred("");
      setStagedPreview(preview);
    } catch {
      setRestoreError("Incorrect passphrase/recovery key or corrupted encrypted record. Original vault preserved.");
    }
  };

  const handleCommitRestore = async () => {
    if (!stagedPreview) return;
    setRestoreError(null);
    try {
      await commitStagedRestore(stagedPreview);
      setPendingBundle(null);
      setStagedPreview(null);
      setRestoreCred("");
      await refreshVaultFromStorage();
      setStatusMsg(`Restored ${stagedPreview.recordCount} verified records. Unlock your vault to view them.`);
    } catch {
      setStagedPreview(null);
      setRestoreCred("");
      setRestoreError("Failed to commit restored backup. Original vault preserved.");
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-interactive)] px-3 py-1 text-xs font-bold text-[var(--brand-mint)]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              End-to-End Encrypted History
            </span>
            <h1 className="mt-2 font-heading text-2xl font-bold text-[var(--text-primary)]">
              Saved Assessments
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)]">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Import Backup
              <input type="file" accept="application/json" onChange={handleImport} className="sr-only" />
            </label>
            <button type="button" onClick={undoRestore}
              className="rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold">
              {t("previous")}
            </button>
            {status === "UNLOCKED" && (
              <>
                <button
                  type="button"
                  onClick={handleExport}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Export Backup
                </button>
                <button
                  type="button"
                  onClick={lockVault}
                  className="rounded-xl bg-[var(--surface-interactive)] px-3.5 py-2 text-xs font-bold text-[var(--brand-mint)]"
                >
                  Lock Vault
                </button>
              </>
            )}
          </div>
        </div>

        {statusMsg && (
          <p className="mt-4 rounded-xl border border-[var(--brand-mint)]/40 bg-[var(--risk-low-bg)] px-4 py-2.5 text-xs text-[var(--risk-low)]">
            {statusMsg}
          </p>
        )}

        {restoreError && (
          <p role="alert" className="mt-4 rounded-xl border border-[var(--risk-critical)]/40 bg-[var(--risk-critical-bg)] px-4 py-2.5 text-xs text-[var(--risk-critical)]">
            {restoreError}
          </p>
        )}

        {pendingBundle && !stagedPreview && (
          <form onSubmit={handleVerifyBackup} className="mt-4 space-y-3 rounded-[18px] border border-[var(--brand-blue)]/40 bg-[var(--background-secondary)] p-5">
            <h2 className="font-heading text-sm font-bold text-[var(--text-primary)]">
              Step 2: Verify Backup Credentials Before Replacing Active Vault
            </h2>
            <div className="flex flex-wrap gap-2">
              <select
                aria-label="Credential type"
                value={restoreCredType}
                onChange={(e) => setRestoreCredType(e.target.value as "passphrase" | "recoveryKey")}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                <option value="passphrase">Vault Passphrase</option>
                <option value="recoveryKey">256-bit Recovery Key</option>
              </select>
              <input
                type="password"
                value={restoreCred}
                onChange={(e) => setRestoreCred(e.target.value)}
                placeholder="Enter passphrase or recovery key"
                className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <button type="submit" className="rounded-xl bg-[var(--brand-blue)] px-4 py-2 text-xs font-bold text-white">
                Verify Backup
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingBundle(null);
                  setRestoreCred("");
                }}
                className="rounded-xl border border-[var(--border)] px-3 py-2 text-xs text-[var(--text-secondary)]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {stagedPreview && (
          <div className="mt-4 space-y-3 rounded-[18px] border border-[var(--brand-mint)]/50 bg-[var(--background-secondary)] p-5">
            <h2 className="font-heading text-sm font-bold text-[var(--text-primary)]">
              Step 3: Confirm Verified Restoration ({stagedPreview.recordCount} records)
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              All records decrypted successfully in memory (exported {stagedPreview.exportedAt}). Confirm to replace your local vault.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleCommitRestore}
                className="rounded-xl bg-[var(--brand-mint)] px-4 py-2 text-xs font-bold text-[#050D20]"
              >
                Confirm & Restore Vault
              </button>
              <button
                type="button"
                onClick={() => {
                  setStagedPreview(null);
                  setPendingBundle(null);
                  setRestoreCred("");
                }}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs text-[var(--text-secondary)]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {status === "NOT_INITIALISED" && (
          <div className="mt-8 rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--background-secondary)] p-8 text-center">
            <p className="text-sm font-semibold text-[var(--text-primary)]">No encrypted vault created yet.</p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Create a local AES-256-GCM vault to save and search assessments privately.
            </p>
            <Link
              href="/vault/setup"
              className="mt-4 inline-flex rounded-xl bg-[var(--brand-blue)] px-5 py-2.5 text-xs font-bold text-white"
            >
              Create Encrypted Vault
            </Link>
          </div>
        )}

        {status === "LOCKED" && (
          <div className="mt-8 rounded-[18px] border border-[var(--border)] bg-[var(--background-secondary)] p-8 text-center">
            <p className="text-sm font-semibold text-[var(--text-primary)]">Your vault is locked.</p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Unlock with your passphrase to decrypt your saved assessments on this device.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <Link
                href="/vault/unlock"
                className="rounded-xl bg-[var(--brand-blue)] px-5 py-2.5 text-xs font-bold text-white"
              >
                Unlock Vault
              </Link>
              <Link
                href="/vault/recover"
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-xs font-bold text-[var(--text-primary)]"
              >
                Recover
              </Link>
            </div>
          </div>
        )}

        {status === "UNLOCKED" && (
          <div className="mt-6">
            {/* Local Client-Side Search & Filters */}
            <div className="flex flex-wrap gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search decrypted assessments locally..."
                  aria-label="Search saved assessments"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] py-2 pl-9 pr-3 text-xs text-[var(--text-primary)]"
                />
              </div>
              <select
                aria-label="Filter by risk"
                value={riskFilter}
                onChange={(e) => setRiskFilter(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                <option value="ALL">All Risks</option>
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="SUSPICIOUS">Suspicious</option>
                <option value="LOW_OBSERVED_RISK">Low Observed</option>
              </select>
              <select
                aria-label="Filter by type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                <option value="ALL">All Types</option>
                <option value="message">Message</option>
                <option value="url">Website</option>
                <option value="qr">QR Code</option>
              </select>
              {entries.length > 0 && (
                <button
                  type="button"
                  onClick={deleteAllEntries}
                  className="rounded-xl border border-[var(--risk-critical)]/40 bg-[var(--risk-critical-bg)] px-3 py-2 text-xs font-semibold text-[var(--risk-critical)]"
                >
                  Delete All
                </button>
              )}
            </div>

            {filtered.length === 0 ? (
              <div className="mt-6 rounded-[18px] border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--text-secondary)]">
                {entries.length === 0
                  ? "No saved assessments yet. Check a message and click 'Save to Vault'."
                  : "No matching assessments found."}
              </div>
            ) : (
              <div className="mt-6 space-y-4">
                {filtered.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-[18px] border border-[var(--border)] bg-[var(--background-secondary)] p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-[var(--surface-interactive)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--brand-mint)]">
                          {entry.assessment.risk_level}
                        </span>
                        <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                          {entry.assessment.input_type} • {entry.assessment.category}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateEntry({ ...entry, resolved: !entry.resolved })}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                            entry.resolved
                              ? "bg-[var(--risk-low-bg)] text-[var(--risk-low)]"
                              : "border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]"
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {entry.resolved ? "Resolved" : "Mark Resolved"}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteEntry(entry.id)}
                          aria-label="Delete saved assessment"
                          className="rounded-lg p-1.5 text-[var(--risk-critical)] hover:bg-[var(--risk-critical-bg)]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
                      {entry.assessment.summary}
                    </p>
                    {entry.assessment.redacted_preview && (
                      <p className="mt-1 font-mono-tech text-xs text-[var(--text-secondary)]">
                        {entry.assessment.redacted_preview}
                      </p>
                    )}

                    <input
                      type="text"
                      value={entry.notes}
                      onChange={(e) => updateEntry({ ...entry, notes: e.target.value })}
                      placeholder="Add private note (encrypted locally)..."
                      aria-label="Private note"
                      className="mt-3 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
