"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { getSupabaseClient } from "@/lib/supabase/client";

export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      router.replace("/auth/login");
      return;
    }
    supabase.auth.getSession().then(() => {
      router.replace("/dashboard");
    });
  }, [router]);

  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-[var(--text-secondary)]">
      Completing sign-in...
    </div>
  );
}
