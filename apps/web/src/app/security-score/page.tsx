"use client";

import { useState } from "react";

type CheckStatus = "completed" | "recommended" | "unknown";

const SECURITY_ITEMS = [
  { key: "mfa", label: "Multi-factor authentication (2FA) enabled on email and banking" },
  { key: "password_manager", label: "Using unique passwords (or a password manager)" },
  { key: "account_recovery", label: "Recovery email and phone number are up to date" },
  { key: "software_updates", label: "Phone and browser security updates installed regularly" },
  { key: "screen_lock", label: "Strong PIN/biometric screen lock enabled on all devices" },
  { key: "backups", label: "Important photos and documents backed up safely" },
  { key: "financial_alerts", label: "SMS/app transaction alerts enabled for bank and UPI" },
  { key: "social_privacy", label: "Social media profiles reviewed for privacy" },
  { key: "link_awareness", label: "Habit of verifying urgent links via official apps" },
];

export default function SecurityScorePage() {
  const [statuses, setStatuses] = useState<Record<string, CheckStatus>>(() =>
    Object.fromEntries(SECURITY_ITEMS.map((i) => [i.key, "unknown" as CheckStatus]))
  );

  const completedCount = Object.values(statuses).filter((s) => s === "completed").length;
  const recommendedCount = Object.values(statuses).filter((s) => s === "recommended").length;
  const unknownCount = Object.values(statuses).filter((s) => s === "unknown").length;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
        <span className="inline-block rounded-full bg-[#F7F9FC] border border-[#E2E8F0] px-3 py-1 text-xs font-semibold text-[#475569]">
          Self-reported checklist (no automatic device inspection)
        </span>
        <h1 className="mt-3 font-heading text-2xl font-bold text-[#0B1220]">
          Personal Security Assessment
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          Web browsers cannot inspect your private accounts or device settings. Mark each item
          honestly to track your personal security habits.
        </p>

        <div className="mt-5 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl border border-[#E2E8F0] bg-emerald-50 p-3">
            <p className="text-xl font-bold text-[#15803D]">{completedCount}</p>
            <p className="text-xs font-medium text-[#15803D]">Completed</p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-amber-50 p-3">
            <p className="text-xl font-bold text-[#B45309]">{recommendedCount}</p>
            <p className="text-xs font-medium text-[#B45309]">Needs attention</p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-3">
            <p className="text-xl font-bold text-[#475569]">{unknownCount}</p>
            <p className="text-xs font-medium text-[#475569]">Unknown</p>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          {SECURITY_ITEMS.map((item) => (
            <div
              key={item.key}
              className="flex flex-col gap-2 rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="text-sm font-medium text-[#111827]">{item.label}</span>
              <select
                aria-label={item.label}
                value={statuses[item.key]}
                onChange={(e) =>
                  setStatuses((prev) => ({ ...prev, [item.key]: e.target.value as CheckStatus }))
                }
                className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1220] min-h-[38px]"
              >
                <option value="unknown">Unknown</option>
                <option value="completed">Completed</option>
                <option value="recommended">Needs improvement</option>
              </select>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
