"use client";

import { useEffect, useState } from "react";
import { KingfisherMark } from "@/components/brand/KingfisherMark";

interface Props {
  stages: string[];
}

export function AnalysisProgress({ stages }: Props) {
  const [stageIdx, setStageIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setStageIdx((prev) => (prev + 1) % stages.length);
    }, 1100);
    return () => clearInterval(id);
  }, [stages.length]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="mt-5 flex items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
    >
      <KingfisherMark state="analyzing" size={48} />
      <div>
        <p className="text-sm font-semibold text-[var(--text-primary)]">
          {stages[stageIdx]}
        </p>
        <div className="mt-2 h-1.5 w-48 overflow-hidden rounded-full bg-[var(--surface-interactive)]">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-[var(--brand-mint)]" />
        </div>
      </div>
    </div>
  );
}
