"use client";

import { AlertTriangle, Check, XCircle } from "lucide-react";

export type KingfisherState = "idle" | "ready" | "analyzing" | "complete" | "warning" | "error";

interface Props {
  state?: KingfisherState;
  size?: number;
}

export function KingfisherMark({ state = "idle", size = 44 }: Props) {
  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      {state === "analyzing" && (
        <svg
          className="cs-arc-spin absolute inset-0 h-full w-full"
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="24"
            cy="24"
            r="22"
            stroke="var(--brand-blue)"
            strokeOpacity="0.25"
            strokeWidth="2.5"
          />
          <path
            d="M24 2 A22 22 0 0 1 46 24"
            stroke="var(--brand-mint)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      )}

      <img
        src="/brand/cybersaathi-dark.jpg"
        alt="CyberSaathi Kingfisher"
        className={`rounded-full object-cover transition-transform duration-150 ${
          state === "ready" ? "ring-2 ring-[var(--brand-mint)]/60" : ""
        }`}
        style={{ width: size - 6, height: size - 6 }}
      />

      {state === "complete" && (
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--brand-mint)] text-[#050D20] shadow-sm"
        >
          <Check className="h-3 w-3 stroke-[3]" />
        </span>
      )}

      {state === "warning" && (
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--brand-orange)] text-[#050D20] shadow-sm"
        >
          <AlertTriangle className="h-3 w-3 stroke-[2.5]" />
        </span>
      )}

      {state === "error" && (
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--risk-critical)] text-white shadow-sm"
        >
          <XCircle className="h-3 w-3" />
        </span>
      )}
    </div>
  );
}
