"use client";

import Link from "next/link";
import {
  Bot,
  CheckSquare,
  History,
  KeyRound,
  LifeBuoy,
  Lock,
  SearchCheck,
  ShieldCheck,
} from "lucide-react";
import { usePrivacy } from "@/lib/privacy/PrivacyProvider";
import { useVault } from "@/lib/vault/VaultProvider";

export default function DashboardPage() {
  const { mode } = usePrivacy();
  const { status: vaultStatus, entries } = useVault();

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
              Personal Safety Dashboard
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Live status calculated locally from your browser privacy policy and encrypted vault.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-interactive)] px-3 py-1 text-xs font-bold text-[var(--brand-mint)]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Mode: {mode}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1 text-xs font-bold text-[var(--text-primary)]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Vault: {vaultStatus}
            </span>
          </div>
        </div>

        {/* Live Local Summary */}
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-[18px] border border-[var(--border)] bg-[var(--background-secondary)] p-5">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">Saved Assessments</p>
            <p className="mt-1 font-heading text-2xl font-bold text-[var(--text-primary)]">
              {vaultStatus === "UNLOCKED" ? entries.length : "—"}
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">
              {vaultStatus === "UNLOCKED"
                ? "Decrypted locally in memory"
                : vaultStatus === "LOCKED"
                ? "Unlock vault to view count"
                : "No vault created yet"}
            </p>
          </div>

          <div className="rounded-[18px] border border-[var(--border)] bg-[var(--background-secondary)] p-5">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">Processing Boundary</p>
            <p className="mt-1 font-heading text-lg font-bold text-[var(--brand-mint)]">
              {mode === "PRIVATE" ? "On-Device Only" : mode}
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">
              {mode === "PRIVATE" ? "Zero private content transmitted" : "Optional external features enabled"}
            </p>
          </div>

          <div className="rounded-[18px] border border-[var(--border)] bg-[var(--background-secondary)] p-5">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">Recovery Readiness</p>
            <p className="mt-1 font-heading text-lg font-bold text-[var(--text-primary)]">
              {vaultStatus === "NOT_INITIALISED" ? "Not Set Up" : "Recovery Key Enrolled"}
            </p>
            <Link href="/vault/recover" className="mt-1 inline-block text-[11px] font-semibold text-[var(--brand-blue-light)] hover:underline">
              Manage Recovery →
            </Link>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/#scam-checker"
            className="rounded-[18px] border border-[var(--border)] bg-[var(--background-secondary)] p-5 hover:border-[var(--brand-blue)] transition-colors"
          >
            <SearchCheck className="h-5 w-5 text-[var(--brand-blue-light)]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-base font-bold text-[var(--text-primary)]">Check for Scam</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">On-device analysis for messages, URLs, and QR codes.</p>
          </Link>

          <Link
            href="/history"
            className="rounded-[18px] border border-[var(--border)] bg-[var(--background-secondary)] p-5 hover:border-[var(--brand-blue)] transition-colors"
          >
            <History className="h-5 w-5 text-[var(--brand-mint)]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-base font-bold text-[var(--text-primary)]">Encrypted History</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">Search, manage, and export AES-256-GCM saved records.</p>
          </Link>

          <Link
            href="/security-score"
            className="rounded-[18px] border border-[var(--border)] bg-[var(--background-secondary)] p-5 hover:border-[var(--brand-blue)] transition-colors"
          >
            <CheckSquare className="h-5 w-5 text-[var(--brand-mint)]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-base font-bold text-[var(--text-primary)]">Security Checklist</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">Self-reported security habits and improvement steps.</p>
          </Link>

          <Link
            href="/assistant"
            className="rounded-[18px] border border-[var(--border)] bg-[var(--background-secondary)] p-5 hover:border-[var(--brand-blue)] transition-colors"
          >
            <Bot className="h-5 w-5 text-[var(--brand-blue-light)]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-base font-bold text-[var(--text-primary)]">Saathi AI</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">Local knowledge assistant in English and Malayalam.</p>
          </Link>

          <Link
            href="/settings/privacy"
            className="rounded-[18px] border border-[var(--border)] bg-[var(--background-secondary)] p-5 hover:border-[var(--brand-blue)] transition-colors"
          >
            <KeyRound className="h-5 w-5 text-[var(--brand-orange)]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-base font-bold text-[var(--text-primary)]">Privacy Control Centre</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">Processing mode, auto-lock, and encryption controls.</p>
          </Link>

          <Link
            href="/emergency"
            className="rounded-[18px] border border-[var(--brand-orange)]/40 bg-[var(--background-secondary)] p-5 hover:border-[var(--brand-orange)] transition-colors"
          >
            <LifeBuoy className="h-5 w-5 text-[var(--brand-orange)]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-base font-bold text-[var(--text-primary)]">Emergency Assistance</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">Offline-capable recovery checklists and official helplines.</p>
          </Link>
        </div>
      </div>
    </div>
  );
}
