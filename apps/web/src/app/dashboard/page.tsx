import Link from "next/link";
import { CheckSquare, History, LifeBuoy, SearchCheck, Settings, ShieldAlert } from "lucide-react";

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
        <h1 className="font-heading text-2xl font-bold text-[#0B1220]">
          Personal Safety Dashboard
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          Anonymous mode is active. CyberSaathi never fabricates account activity or random security scores.
          Sign-in with Supabase Auth is optional and requires provider configuration in <code>.env</code>.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/#scam-checker"
            className="rounded-2xl border border-[#E2E8F0] bg-[#F7F9FC] p-5 hover:border-[#2563EB] transition-colors"
          >
            <SearchCheck className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-base font-bold text-[#0B1220]">Check for Scam</h2>
            <p className="mt-1 text-xs text-[#475569]">Analyze messages, websites, screenshots, and QR codes.</p>
          </Link>

          <Link
            href="/security-score"
            className="rounded-2xl border border-[#E2E8F0] bg-[#F7F9FC] p-5 hover:border-[#2563EB] transition-colors"
          >
            <CheckSquare className="h-5 w-5 text-[#0D9488]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-base font-bold text-[#0B1220]">Personal Security Checklist</h2>
            <p className="mt-1 text-xs text-[#475569]">Self-reported security habits and improvement steps.</p>
          </Link>

          <Link
            href="/history"
            className="rounded-2xl border border-[#E2E8F0] bg-[#F7F9FC] p-5 hover:border-[#2563EB] transition-colors"
          >
            <History className="h-5 w-5 text-[#0B1220]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-base font-bold text-[#0B1220]">Saved History</h2>
            <p className="mt-1 text-xs text-[#475569]">Explicitly saved redacted assessments (requires sign-in).</p>
          </Link>

          <Link
            href="/emergency"
            className="rounded-2xl border border-[#E2E8F0] bg-red-50/50 p-5 hover:border-[#DC2626] transition-colors"
          >
            <LifeBuoy className="h-5 w-5 text-[#DC2626]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-base font-bold text-[#0B1220]">Emergency Assistance</h2>
            <p className="mt-1 text-xs text-[#475569]">Immediate recovery checklists and official helplines.</p>
          </Link>

          <Link
            href="/assistant"
            className="rounded-2xl border border-[#E2E8F0] bg-[#F7F9FC] p-5 hover:border-[#2563EB] transition-colors"
          >
            <ShieldAlert className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-base font-bold text-[#0B1220]">Saathi AI</h2>
            <p className="mt-1 text-xs text-[#475569]">Ask cybersecurity questions in English or Malayalam.</p>
          </Link>

          <Link
            href="/settings"
            className="rounded-2xl border border-[#E2E8F0] bg-[#F7F9FC] p-5 hover:border-[#2563EB] transition-colors"
          >
            <Settings className="h-5 w-5 text-[#475569]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-base font-bold text-[#0B1220]">Privacy & Settings</h2>
            <p className="mt-1 text-xs text-[#475569]">Language, consent, data export, and deletion controls.</p>
          </Link>
        </div>
      </div>
    </div>
  );
}
