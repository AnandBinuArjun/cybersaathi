"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LockOpen } from "lucide-react";
import { useVault } from "@/lib/vault/VaultProvider";

export default function VaultUnlockPage() {
  const { unlockVault } = useVault();
  const router = useRouter();
  const [passphrase, setPassphrase] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await unlockVault(passphrase);
      router.push("/history");
    } catch {
      setError("Incorrect passphrase or corrupted vault data.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <h1 className="font-heading text-2xl font-bold text-[var(--text-primary)] flex items-center gap-2">
          <LockOpen className="h-5 w-5 text-[var(--brand-mint)]" aria-hidden="true" />
          Unlock Encrypted Vault
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Enter your passphrase to decrypt your locally stored assessments.
        </p>

        <form onSubmit={handleUnlock} className="mt-5 space-y-4">
          <input
            type="password"
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
            placeholder="Vault passphrase"
            aria-label="Vault passphrase"
            className="w-full rounded-[14px] border border-[var(--border)] bg-[var(--background-secondary)] px-4 py-3 text-sm text-[var(--text-primary)]"
          />
          {error && <p className="text-xs font-medium text-[var(--risk-critical)]">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[48px] rounded-xl bg-[var(--brand-blue)] px-5 py-3 text-sm font-bold text-white hover:bg-[var(--brand-blue-hover)] disabled:opacity-60"
          >
            {busy ? "Decrypting..." : "Unlock Vault"}
          </button>
        </form>

        <div className="mt-5 flex justify-between text-xs text-[var(--brand-mint)]">
          <Link href="/vault/recover" className="hover:underline">Use Recovery Key</Link>
          <Link href="/vault/setup" className="hover:underline">Create New Vault</Link>
        </div>
      </div>
    </div>
  );
}
