"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Download, KeyRound, Lock } from "lucide-react";
import { useVault } from "@/lib/vault/VaultProvider";

export default function VaultSetupPage() {
  const { createVault } = useVault();
  const [passphrase, setPassphrase] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recoveryKey, setRecoveryKey] = useState<string | null>(null);
  const [confirmedSaved, setConfirmedSaved] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (passphrase.length < 8) {
      setError("Passphrase must be at least 8 characters.");
      return;
    }
    if (passphrase !== confirm) {
      setError("Passphrases do not match.");
      return;
    }
    setBusy(true);
    try {
      const rk = await createVault(passphrase);
      setRecoveryKey(rk);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create encrypted vault.");
    } finally {
      setBusy(false);
    }
  };

  const downloadRecoveryKit = () => {
    if (!recoveryKey) return;
    const blob = new Blob(
      [
        `CyberSaathi Encrypted Vault Recovery Kit\nCreated: ${new Date().toISOString()}\n\nRecovery Key:\n${recoveryKey}\n\nKeep this key offline. If you lose access to all authorised devices and your recovery key, CyberSaathi cannot recover your encrypted data.\n`,
      ],
      { type: "text/plain" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cybersaathi-recovery-kit.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-interactive)] px-3 py-1 text-xs font-bold text-[var(--brand-mint)]">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          AES-256-GCM Encrypted Vault
        </span>
        <h1 className="mt-3 font-heading text-2xl font-bold text-[var(--text-primary)]">
          Create Your Encrypted Vault
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Your vault encrypts saved assessments locally on your device before storing them. Your passphrase never leaves your browser.
        </p>

        {!recoveryKey ? (
          <form onSubmit={handleCreate} className="mt-6 space-y-4">
            <div>
              <label htmlFor="vault-pass" className="block text-xs font-semibold text-[var(--text-primary)]">
                Vault Passphrase (min 8 characters)
              </label>
              <input
                id="vault-pass"
                type="password"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                className="mt-1.5 w-full rounded-[14px] border border-[var(--border)] bg-[var(--background-secondary)] px-4 py-3 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label htmlFor="vault-pass-confirm" className="block text-xs font-semibold text-[var(--text-primary)]">
                Confirm Passphrase
              </label>
              <input
                id="vault-pass-confirm"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="mt-1.5 w-full rounded-[14px] border border-[var(--border)] bg-[var(--background-secondary)] px-4 py-3 text-sm text-[var(--text-primary)]"
              />
            </div>
            {error && <p className="text-xs font-medium text-[var(--risk-critical)]">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[48px] rounded-xl bg-[var(--brand-blue)] px-5 py-3 text-sm font-bold text-white hover:bg-[var(--brand-blue-hover)] disabled:opacity-60"
            >
              {busy ? "Generating keys..." : "Create Encrypted Vault"}
            </button>
          </form>
        ) : (
          <div className="mt-6 space-y-4 rounded-[18px] border border-[var(--brand-mint)]/40 bg-[var(--background-secondary)] p-5">
            <h2 className="font-heading text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[var(--brand-orange)]" aria-hidden="true" />
              Save Your 256-Bit Recovery Key
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              If you lose access to all authorised devices and your recovery key, CyberSaathi may be unable to recover your encrypted data.
            </p>
            <code className="font-mono-tech block rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-xs text-[var(--brand-mint)] break-all">
              {recoveryKey}
            </code>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={downloadRecoveryKit}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-bold text-[var(--text-primary)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download Recovery Kit
              </button>
              <label className="inline-flex items-center gap-2 text-xs text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={confirmedSaved}
                  onChange={(e) => setConfirmedSaved(e.target.checked)}
                />
                I have saved my recovery key offline
              </label>
            </div>
            {confirmedSaved && (
              <Link
                href="/history"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-mint)] px-5 py-2.5 text-xs font-bold text-[#050D20]"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Continue to Encrypted History
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
