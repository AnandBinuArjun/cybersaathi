"use client";

import { useTranslations } from "next-intl";
import { hostedAccounts } from "@/lib/supabase/account";
import Link from "next/link";
import { useState } from "react";
import { KeyRound, Lock, ShieldCheck, Trash2 } from "lucide-react";
import { usePrivacy } from "@/lib/privacy/PrivacyProvider";
import type { ProcessingMode } from "@/lib/privacy/processingModes";
import { isLocalOnlyBuild } from "@/lib/privacy/privacyPolicy";
import { useVault } from "@/lib/vault/VaultProvider";
import type { AutoLockSeconds } from "@/lib/vault/vaultService";

export default function PrivacyControlCentrePage() {
  const copy = useTranslations("offline");
  const { mode, setMode } = usePrivacy();
  const {
    status: vaultStatus,
    entries,
    autoLockSeconds,
    setAutoLockSeconds,
    lockVault,
    deleteAllEntries,
  } = useVault();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const modes: { id: ProcessingMode; title: string; desc: string }[] = [
    {
      id: "PRIVATE",
      title: "PRIVATE MODE (Default)",
      desc: hostedAccounts ? copy("privateDescription") : "All scam analysis, QR decoding, and assistant guidance stay on your device. Zero external calls.",
    },
    {
      id: "BALANCED",
      title: "BALANCED MODE",
      desc: hostedAccounts ? copy("balancedDescription") : "Local analysis by default, plus optional external URL reputation lookup and encrypted sync when authorised.",
    },
    {
      id: "CLOUD_ASSISTED",
      title: "CLOUD ASSISTED MODE",
      desc: "Allows optional redacted Cloud AI after explicit confirmation. Cloud AI is outside E2EE.",
    },
  ];

  const handleDeleteAll = async () => {
    await deleteAllEntries();
    setStatusMsg("Deleted all locally stored encrypted vault records.");
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-interactive)] px-3 py-1 text-xs font-bold text-[var(--brand-mint)]">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Privacy Control Centre
        </span>
        <h1 className="mt-3 font-heading text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
          Processing Mode, Vault & Encryption
        </h1>

        {statusMsg && (
          <p role="status" className="mt-4 rounded-xl border border-[var(--brand-mint)]/40 bg-[var(--risk-low-bg)] px-4 py-2.5 text-xs font-medium text-[var(--risk-low)]">
            {statusMsg}
          </p>
        )}

        {/* Processing Mode Selector */}
        <div className="mt-6 space-y-3">
          <h2 className="font-heading text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--brand-mint)]" aria-hidden="true" />
            Central Processing Policy
          </h2>
          {modes.filter(m => hostedAccounts ? m.id !== "CLOUD_ASSISTED" : !isLocalOnlyBuild() || m.id === "PRIVATE").map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMode(m.id);
                  setStatusMsg(`Processing mode updated to ${m.id}.`);
                }}
                className={`w-full rounded-[18px] border p-4 text-left transition-colors ${
                  active
                    ? "border-[var(--brand-mint)] bg-[var(--surface-interactive)]"
                    : "border-[var(--border)] bg-[var(--background-secondary)] hover:border-[var(--brand-blue)]"
                }`}
              >
                <p className="text-sm font-bold text-[var(--text-primary)]">{m.title}</p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">{m.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Vault Status & Auto-Lock */}
        <div className="mt-6 rounded-[18px] border border-[var(--border)] bg-[var(--background-secondary)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[var(--brand-orange)]" aria-hidden="true" />
                Encrypted Vault Status: {vaultStatus}
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Decrypted records in memory: {vaultStatus === "UNLOCKED" ? entries.length : 0}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {vaultStatus === "NOT_INITIALISED" && (
                <Link href="/vault/setup" className="rounded-xl bg-[var(--brand-blue)] px-4 py-2 text-xs font-bold text-white">
                  Create Vault
                </Link>
              )}
              {vaultStatus === "LOCKED" && (
                <Link href="/vault/unlock" className="rounded-xl bg-[var(--brand-blue)] px-4 py-2 text-xs font-bold text-white">
                  Unlock Vault
                </Link>
              )}
              {vaultStatus === "UNLOCKED" && (
                <button type="button" onClick={lockVault} className="rounded-xl bg-[var(--surface-interactive)] px-4 py-2 text-xs font-bold text-[var(--brand-mint)]">
                  Lock Now
                </button>
              )}
              <Link href="/vault/recover" className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-bold text-[var(--text-primary)]">
                Recovery
              </Link>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
            <label htmlFor="autolock-select" className="text-xs font-semibold text-[var(--text-primary)]">
              Auto-lock timer:
            </label>
            <select
              id="autolock-select"
              value={autoLockSeconds}
              onChange={(e) => setAutoLockSeconds(Number(e.target.value) as AutoLockSeconds)}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
            >
              <option value={0}>Immediately on background</option>
              <option value={60}>After 1 minute</option>
              <option value={300}>After 5 minutes</option>
              <option value={900}>After 15 minutes</option>
            </select>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleDeleteAll}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--risk-critical)]/40 bg-[var(--risk-critical-bg)] px-4 py-2 text-xs font-bold text-[var(--risk-critical)]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete All Local Encrypted Data
          </button>

          <div className="flex gap-4 text-xs font-semibold text-[var(--brand-mint)]">
            <Link href="/history" className="hover:underline">Encrypted History</Link>
            <Link href="/privacy" className="hover:underline">Trust Centre</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
