import Link from "next/link";

export default function HistoryPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
        <h1 className="font-heading text-2xl font-bold text-[#0B1220]">Saved Analysis History</h1>
        <p className="mt-2 text-sm text-[#475569]">
          Anonymous checks are never saved automatically. To explicitly save redacted assessment
          summaries across sessions, configure Supabase Authentication in <code>.env</code> and sign in.
        </p>
        <div className="mt-6 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F7F9FC] p-6 text-center">
          <p className="text-sm font-medium text-[#111827]">No saved assessments in anonymous mode.</p>
          <Link
            href="/#scam-checker"
            className="mt-4 inline-flex rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
          >
            Run a new anonymous check
          </Link>
        </div>
      </div>
    </div>
  );
}
