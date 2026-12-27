"use client";

import { useState } from "react";
import type { LanguageCode } from "@/lib/types";

interface SpanMatch {
  phrase: string;
  categoryEn: string;
  categoryMl: string;
  whyEn: string;
  whyMl: string;
}

const SPAN_PATTERNS: { re: RegExp; categoryEn: string; categoryMl: string; whyEn: string; whyMl: string }[] = [
  {
    re: /\b(share|send|verify)\b.{0,20}\b(otp|pin|cvv|password)\b/i,
    categoryEn: "Confidential information request",
    categoryMl: "രഹസ്യ വിവരങ്ങൾ ആവശ്യപ്പെടുന്നു",
    whyEn: "Banks and legitimate services never ask you to share an OTP or PIN.",
    whyMl: "ബാങ്കുകളും സേവനങ്ങളും ഒരിക്കലും OTP അല്ലെങ്കിൽ PIN ചോദിക്കില്ല.",
  },
  {
    re: /\b(act now|immediately|urgent|within \d+ hours?|last warning)\b/i,
    categoryEn: "Artificial urgency",
    categoryMl: "അനാവശ്യ സമ്മർദ്ദം",
    whyEn: "Scammers create time pressure so you act before verifying.",
    whyMl: "ചിന്തിക്കാനോ പരിശോധിക്കാനോ സമയം നൽകാതെ സമ്മർദ്ദം ചെലുത്തുന്നു.",
  },
  {
    re: /\b(account.{0,15}blocked|kyc.{0,15}expired)\b/i,
    categoryEn: "Account suspension threat",
    categoryMl: "അക്കൗണ്ട് ബ്ലോക്ക് ഭീഷണി",
    whyEn: "False suspension threats push users into clicking phishing links.",
    whyMl: "അക്കൗണ്ട് ബ്ലോക്ക് ആകുമെന്ന വ്യാജ ഭീഷണിയിലൂടെ ലിങ്കുകളിൽ ക്ലിക്ക് ചെയ്യിക്കുന്നു.",
  },
  {
    re: /\b(registration fee|training fee|visa fee|security deposit)\b/i,
    categoryEn: "Advance-fee recruitment indicator",
    categoryMl: "മുൻകൂർ ജോലി ഫീസ് സൂചന",
    whyEn: "Legitimate employers do not charge upfront fees to hire candidates.",
    whyMl: "യഥാർത്ഥ തൊഴിലുടമകൾ ജോലിക്കായി മുൻകൂർ ഫീസ് ഈടാക്കില്ല.",
  },
  {
    re: /(https?:\/\/[^\s]+)/i,
    categoryEn: "Embedded link",
    categoryMl: "സന്ദേശത്തിലെ ലിങ്ക്",
    whyEn: "Verify the exact domain independently before opening or logging in.",
    whyMl: "ലിങ്ക് തുറക്കുന്നതിന് മുമ്പ് വെബ്സൈറ്റ് വിലാസം ഉറപ്പുവരുത്തുക.",
  },
];

export function HighlightedMessage({
  redactedPreview,
  language,
  isProtectiveOnly,
}: {
  redactedPreview: string;
  language: LanguageCode;
  isProtectiveOnly?: boolean;
}) {
  const [selected, setSelected] = useState<SpanMatch | null>(null);

  if (!redactedPreview || isProtectiveOnly) {
    return null;
  }

  const matches: SpanMatch[] = [];
  for (const p of SPAN_PATTERNS) {
    const m = redactedPreview.match(p.re);
    if (m?.[0]) {
      matches.push({
        phrase: m[0],
        categoryEn: p.categoryEn,
        categoryMl: p.categoryMl,
        whyEn: p.whyEn,
        whyMl: p.whyMl,
      });
    }
  }

  if (matches.length === 0) return null;

  return (
    <div className="mt-5 rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-5">
      <h3 className="font-heading text-sm font-bold text-[var(--text-primary)]">
        {language === "ml" ? "സാത്തി വിശദീകരണം (Saathi Explain)" : "Saathi Explain — Flagged Phrases"}
      </h3>
      <p className="mt-1 font-mono-tech text-xs text-[var(--text-secondary)] break-words">
        {redactedPreview}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {matches.map((m, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setSelected(m)}
            className="rounded-full border border-[var(--risk-suspicious)]/50 bg-[var(--risk-suspicious-bg)] px-3 py-1 text-xs font-semibold text-[var(--risk-suspicious)] hover:opacity-90"
          >
            “{m.phrase}” — {language === "ml" ? m.categoryMl : m.categoryEn}
          </button>
        ))}
      </div>

      {selected && (
        <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--background-secondary)] p-3 text-xs text-[var(--text-primary)]">
          <p className="font-bold">
            {language === "ml" ? selected.categoryMl : selected.categoryEn}
          </p>
          <p className="mt-1 text-[var(--text-secondary)]">
            {language === "ml" ? selected.whyMl : selected.whyEn}
          </p>
        </div>
      )}
    </div>
  );
}
