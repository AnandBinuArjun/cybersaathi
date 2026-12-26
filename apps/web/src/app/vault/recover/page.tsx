"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { KeyRound } from "lucide-react";
import { useVault } from "@/lib/vault/VaultProvider";

export default function VaultRecoverPage() {
  const { recoverVault } = useVault();
  const router = useRouter();
  const [recoveryKey, setRecoveryKey] = useState("");
  const [newPass, setNewPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRecover = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPass.length < 8) {
      setError("New passphrase must be at least 8 characters.");
      return;
    }
    setBusy(true);
    try {
      await recoverVault(recoveryKey, newPass);
      router.push("/history");
    } catch {
      setError("Recovery key is invalid or does not match this vault.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <div className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <h1 className="font-heading text-2xl font-bold text-[var(--text-primary)] flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-[var(--brand-orange)]" aria-hidden="true" />
          Recover Encrypted Vault
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Enter your 256-bit recovery key and choose a new passphrase. Recovery requires your encrypted records or an imported encrypted backup.
        </p>

        <form onSubmit={handleRecover} className="mt-5 space-y-4">
          <input
            type="text"
            value={recoveryKey}
            onChange={(e) => setRecoveryKey(e.target.value)}
            placeholder="Paste 256-bit recovery key"
            aria-label="Recovery key"
            className="font-mono-tech w-full rounded-[14px] border border-[var(--border)] bg-[var(--background-secondary)] px-4 py-3 text-xs text-[var(--text-primary)]"
          />
          <input
            type="password"
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            placeholder="New vault passphrase (min 8 characters)"
            aria-label="New passphrase"
            className="w-full rounded-[14px] border border-[var(--border)] bg-[var(--background-secondary)] px-4 py-3 text-sm text-[var(--text-primary)]"
          />
          {error && <p className="text-xs font-medium text-[var(--risk-critical)]">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[48px] rounded-xl bg-[var(--brand-blue)] px-5 py-3 text-sm font-bold text-white hover:bg-[var(--brand-blue-hover)] disabled:opacity-60"
          >
            {busy ? "Recovering..." : "Restore Vault Access"}
          </button>
        </form>

        <Link href="/vault/unlock" className="mt-5 inline-block text-xs text-[var(--brand-mint)] hover:underline">
          Back to Unlock
        </Link>
      </div>
    </div>
  );
}
