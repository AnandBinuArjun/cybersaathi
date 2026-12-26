import Link from "next/link";
import { Lock } from "lucide-react";

export default function LoginPage() {
  const supabaseConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-interactive)] px-3 py-1 text-xs font-bold text-[var(--brand-mint)]">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Optional Cloud Sync Account
        </span>
        <h1 className="mt-3 font-heading text-2xl font-bold text-[var(--text-primary)]">
          Sign In to CyberSaathi
        </h1>

        {!supabaseConfigured ? (
          <div className="mt-4 space-y-3 text-sm text-[var(--text-secondary)]">
            <p>
              Cloud authentication (Supabase Auth) is not configured in this environment.
              Anonymous scam checks and your local AES-256-GCM encrypted vault work without signing in.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/#scam-checker" className="rounded-xl bg-[var(--brand-blue)] px-4 py-2 text-xs font-bold text-white">
                Use Anonymous Scanner
              </Link>
              <Link href="/vault/setup" className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-4 py-2 text-xs font-bold text-[var(--text-primary)]">
                Local Encrypted Vault
              </Link>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-[var(--text-secondary)]">
            Supabase authentication is configured. Signing into your account does not unlock your local E2EE vault passphrase.
          </p>
        )}
      </div>
    </div>
  );
}
