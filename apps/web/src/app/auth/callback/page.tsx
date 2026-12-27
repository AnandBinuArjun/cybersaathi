"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabaseClient } from "@/lib/supabase/client";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      router.replace("/auth/login");
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const errDesc = params.get("error_description") || params.get("error");
    if (errDesc) {
      setErrorMsg(errDesc);
      return;
    }

    const nextPath = params.get("next");
    const type = params.get("type");

    supabase.auth.getSession().then(({ data, error }) => {
      if (error || !data.session) {
        setErrorMsg(error?.message || "Authentication session could not be verified.");
        return;
      }
      if (type === "recovery" || nextPath === "/auth/reset-password") {
        router.replace("/auth/reset-password");
      } else {
        router.replace(nextPath && nextPath.startsWith("/") ? nextPath : "/dashboard");
      }
    });
  }, [router]);

  if (errorMsg) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-[24px] border border-[var(--risk-critical)]/40 bg-[var(--surface)] p-6 text-center">
          <p className="text-sm font-semibold text-[var(--risk-critical)]">{errorMsg}</p>
          <Link href="/auth/login" className="mt-4 inline-block text-xs font-bold text-[var(--brand-mint)] hover:underline">
            Return to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-[var(--text-secondary)]">
      Verifying authentication session...
    </div>
  );
}
