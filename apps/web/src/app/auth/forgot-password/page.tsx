"use client";

import Link from "next/link";
import { useState } from "react";
import { getSupabaseClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const supabase = getSupabaseClient();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
      });
      if (err) throw err;
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send recovery email.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <h1 className="font-heading text-2xl font-bold text-[var(--text-primary)]">
          Reset Account Password
        </h1>
        <p className="mt-2 text-xs text-[var(--text-secondary)]">
          Resetting your account password does not reset or unlock your local E2EE vault passphrase.
        </p>

        {!supabase ? (
          <p className="mt-4 text-sm text-[var(--text-secondary)]">
            Supabase Auth is not configured in this environment.
          </p>
        ) : sent ? (
          <p className="mt-5 rounded-xl border border-[var(--brand-mint)]/40 bg-[var(--risk-low-bg)] p-4 text-xs text-[var(--risk-low)]">
            Password recovery link sent to <strong>{email}</strong>.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Account email address"
              className="w-full rounded-[14px] border border-[var(--border)] bg-[var(--background-secondary)] px-4 py-3 text-sm text-[var(--text-primary)]"
            />
            {error && <p className="text-xs text-[var(--risk-critical)]">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[48px] rounded-xl bg-[var(--brand-blue)] px-5 py-3 text-sm font-bold text-white"
            >
              {busy ? "Sending..." : "Send Recovery Email"}
            </button>
          </form>
        )}

        <Link href="/auth/login" className="mt-5 inline-block text-xs text-[var(--brand-mint)] hover:underline">
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}
