"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { KeyRound, Lock, ShieldCheck, Smartphone, Trash2 } from "lucide-react";
import { generateRecoveryKey } from "@/lib/crypto/vaultCrypto";
import { clearAllEncryptedRecords, listEncryptedRecords } from "@/lib/storage/encryptedVaultDb";

export default function PrivacyControlCentrePage() {
  const [privateMode, setPrivateMode] = useState(true);
  const [recoveryKey, setRecoveryKey] = useState<string | null>(null);
  const [localCount, setLocalCount] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("cs_private_mode");
    if (stored !== null) setPrivateMode(stored === "true");
    listEncryptedRecords()
      .then((recs) => setLocalCount(recs.length))
      .catch(() => setLocalCount(0));
  }, []);

  const togglePrivateMode = () => {
    const next = !privateMode;
    setPrivateMode(next);
    localStorage.setItem("cs_private_mode", String(next));
    setStatusMsg(next ? "CyberSaathi Private Mode enabled (local-only)." : "Private Mode disabled.");
  };

  const handleGenerateRecovery = () => {
    setRecoveryKey(generateRecoveryKey());
    setStatusMsg("Generated a new 256-bit recovery key in memory. Save it offline — CyberSaathi never stores it.");
  };

  const handleClearLocal = async () => {
    await clearAllEncryptedRecords();
    setLocalCount(0);
    setStatusMsg("Cleared all encrypted local vault records from IndexedDB.");
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-interactive)] px-3 py-1 text-xs font-bold text-[var(--brand-mint)]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Privacy Control Centre
            </span>
            <h1 className="mt-3 font-heading text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
              Encryption, Devices & Private Mode
            </h1>
          </div>
        </div>

        {statusMsg && (
          <p role="status" className="mt-4 rounded-xl border border-[var(--brand-mint)]/40 bg-[var(--risk-low-bg)] px-4 py-2.5 text-xs font-medium text-[var(--risk-low)]">
            {statusMsg}
          </p>
        )}

        <div className="mt-6 space-y-4">
          {/* Private Mode Toggle */}
          <div className="flex flex-col gap-3 rounded-[18px] border border-[var(--border)] bg-[var(--background-secondary)] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-heading text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--brand-mint)]" aria-hidden="true" />
                CYBERSAATHI PRIVATE MODE
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                All supported scam checks run locally on your device. Zero external AI, OCR, reputation, or sync requests.
              </p>
            </div>
            <button
              type="button"
              onClick={togglePrivateMode}
              className={`min-h-[42px] shrink-0 rounded-xl px-4 py-2 text-xs font-bold ${
                privateMode
                  ? "bg-[var(--brand-mint)] text-[#050D20]"
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)]"
              }`}
            >
              {privateMode ? "Private Mode: ON" : "Private Mode: OFF"}
            </button>
          </div>

          {/* Client-Side Recovery Key */}
          <div className="rounded-[18px] border border-[var(--border)] bg-[var(--background-secondary)] p-5">
            <h2 className="font-heading text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[var(--brand-orange)]" aria-hidden="true" />
              User-Controlled Recovery Key (AES-256-GCM)
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              If you lose access to all authorised devices and your recovery key, CyberSaathi may be unable to recover your encrypted data.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleGenerateRecovery}
                className="rounded-xl bg-[var(--brand-blue)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-blue-hover)]"
              >
                Generate 256-bit Recovery Key
              </button>
              {recoveryKey && (
                <code className="font-mono-tech rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--brand-mint)] break-all">
                  {recoveryKey}
                </code>
              )}
            </div>
          </div>

          {/* Local Encrypted IndexedDB Storage */}
          <div className="flex flex-col gap-3 rounded-[18px] border border-[var(--border)] bg-[var(--background-secondary)] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-heading text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-[var(--brand-blue-light)]" aria-hidden="true" />
                Encrypted Local Storage (IndexedDB)
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Stored encrypted records on this browser: <strong>{localCount}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={handleClearLocal}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--risk-critical)]/40 bg-[var(--risk-critical-bg)] px-4 py-2 text-xs font-bold text-[var(--risk-critical)]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Delete Local Encrypted Data
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-4 text-xs font-semibold text-[var(--brand-mint)]">
          <Link href="/privacy" className="hover:underline">Privacy & Trust Centre</Link>
          <Link href="/settings" className="hover:underline">Back to Settings</Link>
        </div>
      </div>
    </div>
  );
}
