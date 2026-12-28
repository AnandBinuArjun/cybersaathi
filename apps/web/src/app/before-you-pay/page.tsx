"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, CheckCircle2, CreditCard, Lock } from "lucide-react";
import { evaluateMessageLocal, evaluateQrLocal } from "@/lib/localEngine/riskEngine";
import type { AssessmentResponse } from "@/lib/types";

import { useLocale, useMessages } from "next-intl";
import type en from "../../../messages/en.json";
import { paymentDetails } from "@/components/home/safetySignals";

export default function BeforeYouPayPage() {
  const lang = useLocale() === "ml" ? "ml" : "en";
  const t = useMessages().safetyTools as unknown as typeof en.safetyTools;
  const [input, setInput] = useState("");
  const [answers, setAnswers] = useState<Record<number, "yes" | "no" | "unsure">>({});
  const [result, setResult] = useState<AssessmentResponse | null>(null);

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const trimmed = input.trim();
    const res = trimmed.toLowerCase().startsWith("upi://")
      ? evaluateQrLocal(trimmed, lang, "IN")
      : evaluateMessageLocal(trimmed, lang, "IN");
    setResult(res);
  };

  const details = result && input.trim().toLowerCase().startsWith("upi:") ? paymentDetails(input) : null;
  const highRiskAnswers =
    answers[0] === "no" ||
    answers[1] === "no" ||
    answers[2] === "yes" ||
    answers[3] === "yes" ||
    answers[4] === "yes";

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-interactive)] px-3 py-1 text-xs font-bold text-[var(--brand-mint)]">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          {t.privatePay}
        </span>
        <h1 className="mt-3 font-heading text-2xl font-bold text-[var(--text-primary)] sm:text-3xl flex items-center gap-2">
          <CreditCard className="h-6 w-6 text-[var(--brand-orange)]" aria-hidden="true" />
          {t.pay}
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          {t.intro}
        </p>

        <form onSubmit={handleCheck} className="mt-5 space-y-4">
          <textarea
            rows={3}
            value={input}
            onChange={(e) => { setInput(e.target.value); setResult(null); }}
            placeholder={t.payHint} aria-label={t.payHint} spellCheck={false} autoComplete="off"
            className="w-full rounded-[14px] border border-[var(--border)] bg-[var(--background-secondary)] p-4 text-sm text-[var(--text-primary)]"
          />

          <div className="space-y-2.5 rounded-[18px] border border-[var(--border)] bg-[var(--background-secondary)] p-4">
            <p className="text-xs font-bold text-[var(--text-primary)]">{t.list}</p>
            {t.paymentQuestions.map((q, idx) => (
              <div key={idx} className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between text-xs">
                <span className="text-[var(--text-secondary)]">{q}</span>
                <div className="flex gap-1.5">
                  {(["yes", "no", "unsure"] as const).map((opt) => (
                    <button
                      key={t[opt]}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [idx]: opt }))}
                      className={`rounded-lg px-2.5 py-1 font-semibold capitalize border ${
                        answers[idx] === opt
                          ? "bg-[var(--brand-blue)] text-white border-[var(--brand-blue)]"
                          : "bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)]"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="min-h-[48px] rounded-xl bg-[var(--brand-blue)] px-6 py-2.5 text-sm font-bold text-white hover:bg-[var(--brand-blue-hover)]"
          >
            {t.submit}
          </button>
        </form>

        {(result || highRiskAnswers) && (
          <div className="mt-6 space-y-3 rounded-[18px] border border-[var(--brand-orange)]/50 bg-[var(--background-secondary)] p-5">
            {highRiskAnswers && (
              <p className="flex items-center gap-2 text-sm font-bold text-[var(--risk-critical)]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                {t.pause}
              </p>
            )}
            {result && (
              <div className="text-sm text-[var(--text-primary)]">
                <p className="font-bold">{t.assessment} · {result.risk_level}</p>
                <p className="mt-1 text-[var(--text-secondary)]">{result.summary}</p>
                {input.trim().toLowerCase().startsWith("upi:") && (
                  <div className="my-2 break-words">
                    <strong>{details ? t.unverified : t.malformed}</strong>
                    {details && Object.entries(details).map(([k,v]) => (
                      <p key={k}>{t.fields[k as keyof typeof t.fields]} · <bdi>{v}</bdi></p>
                    ))}
                  </div>
                )}
                {result.qr_details && (
                  <p className="mt-2 font-mono-tech text-xs text-[var(--brand-mint)]">
                    {result.qr_details.preview_summary}
                  </p>
                )}
              </div>
            )}
            <p className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--brand-mint)]" />
              {t.warning}{" "}
              <Link href="/emergency" className="font-semibold text-[var(--brand-orange)] hover:underline">
                {t.help}
              </Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
