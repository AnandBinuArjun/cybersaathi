"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Info,
  Languages,
  LifeBuoy,
  Lock,
  Trash2,
  XCircle,
} from "lucide-react";
import type { AssessmentResponse, LanguageCode, RiskLevel } from "@/lib/types";

interface Props {
  result: AssessmentResponse;
  isSwitchingLang: boolean;
  isDeleting: boolean;
  onToggleLanguage: (targetLang: LanguageCode) => void;
  onDelete: () => void;
}

const RISK_STYLES: Record<RiskLevel, { bg: string; border: string; text: string; badge: string }> = {
  CRITICAL: {
    bg: "bg-red-50",
    border: "border-red-200",
    text: "text-[#DC2626]",
    badge: "bg-[#DC2626] text-white",
  },
  HIGH: {
    bg: "bg-red-50/70",
    border: "border-red-200",
    text: "text-[#DC2626]",
    badge: "bg-[#DC2626] text-white",
  },
  SUSPICIOUS: {
    bg: "bg-amber-50",
    border: "border-amber-200",
    text: "text-[#B45309]",
    badge: "bg-[#B45309] text-white",
  },
  CAUTION: {
    bg: "bg-amber-50/60",
    border: "border-amber-200",
    text: "text-[#B45309]",
    badge: "bg-[#B45309] text-white",
  },
  LOW_OBSERVED_RISK: {
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    text: "text-[#15803D]",
    badge: "bg-[#15803D] text-white",
  },
  INSUFFICIENT_INFO: {
    bg: "bg-slate-50",
    border: "border-slate-200",
    text: "text-[#475569]",
    badge: "bg-[#475569] text-white",
  },
};

export function AssessmentResultCard({
  result,
  isSwitchingLang,
  isDeleting,
  onToggleLanguage,
  onDelete,
}: Props) {
  const t = useTranslations("results");
  const style = RISK_STYLES[result.risk_level];
  const nextLang: LanguageCode = result.language === "en" ? "ml" : "en";

  return (
    <section
      aria-live="polite"
      className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-7"
    >
      {/* Top Status Banner */}
      <div className={`rounded-xl border p-4 sm:p-5 ${style.bg} ${style.border}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wide ${style.badge}`}>
              {result.risk_level === "LOW_OBSERVED_RISK" ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : result.risk_level === "CRITICAL" || result.risk_level === "HIGH" ? (
                <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {t(`riskLevels.${result.risk_level}`)}
            </span>
            <span className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-medium text-[#475569]">
              {t("confidenceLabel")}: {t(`confidenceLevels.${result.confidence}`)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isSwitchingLang}
              onClick={() => onToggleLanguage(nextLang)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#0B1220] hover:bg-[#F7F9FC] disabled:opacity-50 min-h-[40px]"
            >
              <Languages className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
              {result.language === "en" ? t("explainInMalayalam") : t("explainInEnglish")}
            </button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={onDelete}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50 disabled:opacity-50 min-h-[40px]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              {t("clearSubmittedData")}
            </button>
          </div>
        </div>

        <p className="mt-3 text-base font-medium leading-relaxed text-[#111827]">
          {result.summary}
        </p>
      </div>

      {/* PII Redaction Notice */}
      {result.pii_detected.length > 0 && result.redacted_preview && (
        <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50/60 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0D9488]">
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>{t("piiRedactedNotice")}</span>
          </div>
          <p className="mt-1.5 font-mono text-xs text-[#475569] break-words">
            {result.redacted_preview}
          </p>
        </div>
      )}

      {/* QR Details Preview */}
      {result.qr_details && (
        <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-4">
          <h3 className="text-sm font-bold text-[#0B1220]">{t("qrPreviewHeading")}</h3>
          <p className="mt-1 text-sm font-medium text-[#111827] break-all">
            {result.qr_details.preview_summary}
          </p>
          <p className="mt-1 text-xs text-[#475569]">{result.qr_details.action_explanation}</p>
        </div>
      )}

      {/* URL Structure Details */}
      {result.url_details && (
        <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-4">
          <h3 className="text-sm font-bold text-[#0B1220]">{t("urlDetailsHeading")}</h3>
          <p className="mt-1 font-mono text-xs text-[#111827] break-all">
            {result.url_details.normalized_url}
          </p>
          <div className="mt-2 flex flex-wrap gap-2 text-xs text-[#475569]">
            <span>Host: <strong>{result.url_details.hostname || "—"}</strong></span>
            <span>• Scheme: <strong>{result.url_details.scheme}</strong></span>
            {result.url_details.is_shortener && <span>• Shortener</span>}
            {result.url_details.is_punycode && <span>• Punycode (IDN)</span>}
            {!result.url_details.ssrf_safe && (
              <span className="text-[#DC2626] font-semibold">• Restricted Target</span>
            )}
          </div>
        </div>
      )}

      {/* Indicators */}
      <div className="mt-6">
        <h3 className="font-heading text-base font-bold text-[#0B1220]">
          {t("indicatorsHeading")}
        </h3>
        {result.indicators.length === 0 ? (
          <p className="mt-2 text-sm text-[#475569]">{t("noIndicators")}</p>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {result.indicators.map((ind, idx) => (
              <li
                key={`${ind.type}-${idx}`}
                className="flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-3 text-sm text-[#111827]"
              >
                <AlertTriangle
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    ind.severity === "critical" || ind.severity === "high"
                      ? "text-[#DC2626]"
                      : "text-[#B45309]"
                  }`}
                  aria-hidden="true"
                />
                <span>{ind.description}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Actions Grid */}
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] p-4">
          <h3 className="font-heading text-sm font-bold text-[#15803D] flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {t("recommendedHeading")}
          </h3>
          <ul className="mt-2.5 space-y-2 text-sm text-[#111827]">
            {result.recommended_actions.map((item, i) => (
              <li key={i} className="leading-relaxed">• {item}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] p-4">
          <h3 className="font-heading text-sm font-bold text-[#DC2626] flex items-center gap-1.5">
            <XCircle className="h-4 w-4" aria-hidden="true" />
            {t("avoidHeading")}
          </h3>
          <ul className="mt-2.5 space-y-2 text-sm text-[#111827]">
            {result.actions_to_avoid.map((item, i) => (
              <li key={i} className="leading-relaxed">• {item}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Official Regional Resources */}
      <div className="mt-6 rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-4">
        <h3 className="font-heading text-sm font-bold text-[#0B1220]">
          {t("officialHeading")} ({result.region})
        </h3>
        <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {result.official_resources.map((res) => (
            <a
              key={res.name}
              href={res.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-3 hover:border-[#2563EB] transition-colors"
            >
              <span className="text-xs font-semibold text-[#0B1220] flex items-center justify-between gap-1">
                {res.name}
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#475569]" aria-hidden="true" />
              </span>
              <span className="mt-1 text-xs font-bold text-[#2563EB]">{res.contact}</span>
            </a>
          ))}
        </div>
      </div>

      {/* Limitations & Coverage */}
      <div className="mt-5 rounded-xl border border-[#E2E8F0] p-4 text-xs text-[#475569]">
        <div className="flex items-center gap-1.5 font-semibold text-[#0B1220]">
          <Info className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
          <span>{t("limitationsHeading")}</span>
        </div>
        <ul className="mt-2 space-y-1">
          {result.limitations.map((lim, i) => (
            <li key={i}>• {lim}</li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-[#475569]">
          Engine v{result.engine_version} • URL Intelligence: {result.source_availability.url_reputation_providers}
        </p>
      </div>

      {/* Emergency CTA */}
      <div className="mt-5 flex justify-end">
        <Link
          href="/emergency"
          className="inline-flex items-center gap-2 rounded-xl bg-[#DC2626] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#B91C1C] transition-colors min-h-[44px]"
        >
          <LifeBuoy className="h-4 w-4" aria-hidden="true" />
          {t("emergencyCta")}
        </Link>
      </div>
    </section>
  );
}
