"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";
import { getSupabaseClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const t = useTranslations("offline");
  const supabase = getSupabaseClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (err) throw err;
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <h1 className="font-heading text-2xl font-bold text-[var(--text-primary)]">
          Create CyberSaathi Account
        </h1>
        <p className="mt-2 text-xs text-[var(--text-secondary)]">
          Optional account for encrypted cloud sync. Basic scam checks never require registration.
        </p>

        {process.env.NEXT_PUBLIC_ACCOUNT_BACKEND === "supabase" && <p className="my-3 text-sm">{t("emailNotice")}</p>}
        {!supabase ? (
          <p className="mt-4 text-sm text-[var(--text-secondary)]">
            Supabase Auth is not configured in this environment.
          </p>
        ) : done ? (
          <div className="mt-5 rounded-xl border border-[var(--brand-mint)]/40 bg-[var(--risk-low-bg)] p-4 text-xs text-[var(--risk-low)]">
            Verification email sent to <strong>{email}</strong>. Please confirm your email before signing in.
          </div>
        ) : (
          <form onSubmit={handleRegister} className="mt-5 space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="w-full rounded-[14px] border border-[var(--border)] bg-[var(--background-secondary)] px-4 py-3 text-sm text-[var(--text-primary)]"
            />
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 8 characters)"
              className="w-full rounded-[14px] border border-[var(--border)] bg-[var(--background-secondary)] px-4 py-3 text-sm text-[var(--text-primary)]"
            />
            {error && <p className="text-xs font-medium text-[var(--risk-critical)]">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[48px] rounded-xl bg-[var(--brand-blue)] px-5 py-3 text-sm font-bold text-white hover:bg-[var(--brand-blue-hover)] disabled:opacity-60"
            >
              {busy ? "Creating account..." : "Create Account"}
            </button>
          </form>
        )}

        <Link href="/auth/login" className="mt-5 inline-block text-xs text-[var(--brand-mint)] hover:underline">
          Already have an account? Sign in
        </Link>
      </div>
    </div>
  );
}
