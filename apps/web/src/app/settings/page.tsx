import Link from "next/link";

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
        <h1 className="font-heading text-2xl font-bold text-[#0B1220]">Account & Privacy Settings</h1>
        <p className="mt-2 text-sm text-[#475569]">
          Manage your language preference from the top navigation bar, or review how CyberSaathi
          protects anonymous checks and redacted assessments.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/privacy"
            className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-4 py-2.5 text-sm font-semibold text-[#0B1220]"
          >
            Privacy & Data Handling
          </Link>
          <Link
            href="/dashboard"
            className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-4 py-2.5 text-sm font-semibold text-[#0B1220]"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
