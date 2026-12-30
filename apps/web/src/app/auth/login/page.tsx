"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Lock, LogOut } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const supabase = getSupabaseClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null);
    });
  }, [supabase]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password });
      if (err) throw err;
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (!supabase) return;
    setError(null);
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (err) setError(err.message);
  };

  const handleResetPassword = async () => {
    if (!supabase || !email.trim()) {
      setError("Enter your email address first to reset your password.");
      return;
    }
    setError(null);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
    });
    if (err) setError(err.message);
    else setMessage("Password reset email sent. Check your inbox.");
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUserEmail(null);
    setMessage("Signed out.");
  };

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

        {!supabase ? (
          <div className="mt-4 space-y-3 text-sm text-[var(--text-secondary)]">
            <p>
              Supabase Auth is not configured in this environment. Anonymous checks and your local AES-256-GCM vault work without signing in.
            </p>
          </div>
        ) : userEmail ? (
          <div className="mt-5 space-y-4">
            <p className="text-sm text-[var(--text-primary)]">
              Signed in as <strong>{userEmail}</strong>.
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Note: Account sign-in is separate from your E2EE vault passphrase.
            </p>
            <div className="flex gap-3">
              <Link href="/dashboard" className="rounded-xl bg-[var(--brand-blue)] px-4 py-2 text-xs font-bold text-white">
                Open Dashboard
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--text-primary)]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              aria-label="Email address"
              className="w-full rounded-[14px] border border-[var(--border)] bg-[var(--background-secondary)] px-4 py-3 text-sm text-[var(--text-primary)]"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              aria-label="Password"
              className="w-full rounded-[14px] border border-[var(--border)] bg-[var(--background-secondary)] px-4 py-3 text-sm text-[var(--text-primary)]"
            />
            {error && <p className="text-xs font-medium text-[var(--risk-critical)]">{error}</p>}
            {message && <p className="text-xs font-medium text-[var(--risk-low)]">{message}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[48px] rounded-xl bg-[var(--brand-blue)] px-5 py-3 text-sm font-bold text-white hover:bg-[var(--brand-blue-hover)] disabled:opacity-60"
            >
              {busy ? "Signing in..." : "Sign In"}
            </button>

            {process.env.NEXT_PUBLIC_ACCOUNT_BACKEND !== "supabase" && <button
              type="button"
              onClick={handleGoogleLogin}
              className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-5 py-2.5 text-xs font-bold text-[var(--text-primary)]"
            >
              Continue with Google
            </button>}

            <div className="flex justify-between pt-2 text-xs text-[var(--brand-mint)]">
              <button type="button" onClick={handleResetPassword} className="hover:underline">
                Forgot password?
              </button>
              <Link href="/auth/register" className="hover:underline">
                Create account
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
