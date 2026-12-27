"use client";

import Link from "next/link";
import { useState } from "react";
import enMessages from "../../../messages/en.json";
import mlMessages from "../../../messages/ml.json";
import {
  AlertOctagon,
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  HelpCircle,
  Info,
  Languages,
  LifeBuoy,
  Lock,
  RotateCcw,
  Save,
  Trash2,
  XCircle,
} from "lucide-react";
import type { AssessmentResponse, LanguageCode, RiskLevel } from "@/lib/types";
import { KingfisherMark } from "@/components/brand/KingfisherMark";
import { HighlightedMessage } from "@/components/explain/HighlightedMessage";
import { checkExternalUrlReputation } from "@/lib/api";
import { usePrivacy } from "@/lib/privacy/PrivacyProvider";
import { useVault } from "@/lib/vault/VaultProvider";

interface Props {
  result: AssessmentResponse;
  isSwitchingLang: boolean;
  isDeleting: boolean;
  onToggleLanguage: (targetLang: LanguageCode) => void;
  onDelete: () => void;
  onReset: () => void;
}

const RISK_STYLE: Record<RiskLevel, { color: string; bg: string }> = {
  CRITICAL: { color: "var(--risk-critical)", bg: "var(--risk-critical-bg)" },
  HIGH: { color: "var(--risk-high)", bg: "var(--risk-high-bg)" },
  SUSPICIOUS: { color: "var(--risk-suspicious)", bg: "var(--risk-suspicious-bg)" },
  CAUTION: { color: "var(--risk-caution)", bg: "var(--risk-caution-bg)" },
  LOW_OBSERVED_RISK: { color: "var(--risk-low)", bg: "var(--risk-low-bg)" },
  INSUFFICIENT_INFO: { color: "var(--risk-unknown)", bg: "var(--risk-unknown-bg)" },
};

export function AssessmentResultCard({
  result,
  isSwitchingLang,
  isDeleting,
  onToggleLanguage,
  onDelete,
  onReset,
}: Props) {
  const resDict = result.language === "ml" ? mlMessages.results : enMessages.results;
  const t = (key: string): string => {
    const parts = key.split(".");
    let cur: unknown = resDict;
    for (const p of parts) {
      if (cur && typeof cur === "object" && p in (cur as Record<string, unknown>)) {
        cur = (cur as Record<string, unknown>)[p];
      } else {
        return key;
      }
    }
    return typeof cur === "string" ? cur : key;
  };
  const { status: vaultStatus, saveAssessment } = useVault();
  const { mode: privacyMode, capabilities } = usePrivacy();
  const [showTech, setShowTech] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [repConfirmOpen, setRepConfirmOpen] = useState(false);
  const [repLoading, setRepLoading] = useState(false);
  const [repResult, setRepResult] = useState<{
    queried_url: string;
    providers: { provider: string; state: string; detail: string }[];
    disclaimer: string;
  } | null>(null);
  const style = RISK_STYLE[result.risk_level];
  const nextLang: LanguageCode = result.language === "en" ? "ml" : "en";

  const handleSaveToVault = async () => {
    setSavedBanner(null);
    if (vaultStatus !== "UNLOCKED") {
      setSavedBanner(
        vaultStatus === "NOT_INITIALISED"
          ? "Create an encrypted vault at /vault/setup to save assessments."
          : "Unlock your encrypted vault at /vault/unlock to save assessments."
      );
      return;
    }
    try {
      await saveAssessment(result);
      setSavedBanner("Encrypted locally with AES-256-GCM and saved to your vault.");
    } catch {
      setSavedBanner("Could not encrypt or save assessment.");
    }
  };

  const headlineText =
    result.risk_level === "LOW_OBSERVED_RISK"
      ? t("lowObservedHeadline")
      : result.risk_level === "INSUFFICIENT_INFO"
      ? t("insufficientHeadline")
      : result.summary;

  return (
    <section
      data-testid="assessment-result"
      aria-live="polite"
      className="mt-8 rounded-[24px] border border-[var(--border)] bg-[var(--surface-elevated)] p-5 shadow-xl shadow-black/20 sm:p-8"
    >
      {/* SECTION A — PRIMARY ASSESSMENT */}
      <div
        className="rounded-[18px] border p-5 sm:p-6"
        style={{ backgroundColor: style.bg, borderColor: style.color }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <KingfisherMark
              state={result.risk_level === "LOW_OBSERVED_RISK" ? "complete" : "warning"}
              size={38}
            />
            <span
              data-testid="risk-level-badge"
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#050D20]"
              style={{ backgroundColor: style.color }}
            >
              {result.risk_level === "LOW_OBSERVED_RISK" ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : result.risk_level === "INSUFFICIENT_INFO" ? (
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              ) : result.risk_level === "CRITICAL" || result.risk_level === "HIGH" ? (
                <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {t(`riskLevels.${result.risk_level}`)}
            </span>

            <span className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]">
              {t("confidenceLabel")}: {t(`confidenceLevels.${result.confidence}`)}
            </span>

            <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
              {result.category}
            </span>
          </div>
        </div>

        <h2
          data-testid="assessment-summary"
          className="mt-4 font-heading text-xl font-bold leading-snug text-[var(--text-primary)] sm:text-2xl"
        >
          {headlineText}
        </h2>
        {result.risk_level === "LOW_OBSERVED_RISK" && (
          <p className="mt-2 text-sm text-[var(--text-secondary)]">{result.summary}</p>
        )}
      </div>

      {/* SECTION B — WHAT SHOULD I DO? */}
      <div className="mt-6 rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-5">
        <h3 className="font-heading text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-[var(--risk-low)]" aria-hidden="true" />
          {t("recommendedHeading")}
        </h3>
        <ol data-testid="recommended-actions" className="mt-3 space-y-2.5 text-sm text-[var(--text-primary)]">
          {result.recommended_actions.map((step, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--surface-interactive)] text-xs font-bold text-[var(--brand-mint)]">
                {i + 1}
              </span>
              <span className="leading-relaxed">{step}</span>
            </li>
          ))}
        </ol>
      </div>

      {result.redacted_preview && (
        <HighlightedMessage
          redactedPreview={result.redacted_preview}
          language={result.language}
          isProtectiveOnly={result.category === "SECURITY_AWARENESS"}
        />
      )}

      {/* Optional External Reputation Check (URL only, outside Private Mode) */}
      {result.input_type === "url" && result.url_details && capabilities.externalReputationLookup && (
        <div className="mt-5 rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-heading text-sm font-bold text-[var(--text-primary)]">
                External URL Reputation (Optional)
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Checking external reputation shares the domain outside local-only processing.
              </p>
            </div>
            {!repConfirmOpen && !repResult && (
              <button
                type="button"
                onClick={() => setRepConfirmOpen(true)}
                className="rounded-xl border border-[var(--brand-blue)] bg-[var(--surface-interactive)] px-4 py-2 text-xs font-bold text-[var(--brand-blue-light)]"
              >
                Check external reputation
              </button>
            )}
          </div>

          {repConfirmOpen && (
            <div className="mt-3 space-y-2.5 rounded-xl border border-[var(--brand-orange)]/40 bg-[var(--background-secondary)] p-4 text-xs">
              <p className="font-semibold text-[var(--text-primary)]">
                Exact URL to check (sensitive query params stripped):
              </p>
              <p className="font-mono-tech break-all text-[var(--brand-mint)]">
                {result.url_details.normalized_url}
              </p>
              <p className="text-[var(--text-secondary)]">
                Providers: Google Web Risk, VirusTotal, URLhaus.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={repLoading}
                  onClick={async () => {
                    setRepLoading(true);
                    try {
                      const out = await checkExternalUrlReputation(
                        result.url_details!.normalized_url,
                        result.language,
                        result.region,
                        privacyMode
                      );
                      setRepResult(out);
                      setRepConfirmOpen(false);
                    } finally {
                      setRepLoading(false);
                    }
                  }}
                  className="rounded-xl bg-[var(--brand-blue)] px-4 py-2 font-bold text-white"
                >
                  {repLoading ? "Checking..." : "Confirm & Check"}
                </button>
                <button
                  type="button"
                  onClick={() => setRepConfirmOpen(false)}
                  className="rounded-xl border border-[var(--border)] px-4 py-2 text-[var(--text-secondary)]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {repResult && (
            <div className="mt-3 space-y-2 text-xs">
              {repResult.providers.map((p) => (
                <div key={p.provider} className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--background-secondary)] px-3 py-2">
                  <span className="font-bold uppercase text-[var(--text-primary)]">{p.provider}</span>
                  <span className="text-[var(--text-secondary)]">{p.state}: {p.detail}</span>
                </div>
              ))}
              <p className="text-[11px] text-[var(--text-muted)]">{repResult.disclaimer}</p>
            </div>
          )}
        </div>
      )}

      {/* SECTION C — WHY WAS THIS FLAGGED? & WHAT TO AVOID */}
      <div data-testid="assessment-indicators" className="mt-5 grid gap-5 md:grid-cols-2">
        <div className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <h3 className="font-heading text-base font-bold text-[var(--text-primary)]">
            {t("indicatorsHeading")}
          </h3>
          {result.indicators.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--text-secondary)]">{t("noIndicators")}</p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {result.indicators.map((ind, idx) => (
                <li
                  key={`${ind.type}-${idx}`}
                  className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--background-secondary)] p-3 text-sm text-[var(--text-primary)]"
                >
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    style={{
                      color:
                        ind.severity === "critical" || ind.severity === "high"
                          ? "var(--risk-critical)"
                          : "var(--risk-suspicious)",
                    }}
                    aria-hidden="true"
                  />
                  <div>
                    <span className="font-mono-tech text-[11px] font-semibold uppercase text-[var(--text-muted)]">
                      {ind.type}
                    </span>
                    <p className="mt-0.5 leading-relaxed">{ind.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <h3 className="font-heading text-base font-bold text-[var(--risk-high)] flex items-center gap-2">
            <XCircle className="h-5 w-5" aria-hidden="true" />
            {t("avoidHeading")}
          </h3>
          <ul className="mt-3 space-y-2.5 text-sm text-[var(--text-primary)]">
            {result.actions_to_avoid.map((item, i) => (
              <li key={i} className="leading-relaxed">
                • {item}
              </li>
            ))}
          </ul>

          {result.official_resources.length > 0 && (
            <div className="mt-5 border-t border-[var(--border)] pt-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                {t("officialHeading")} ({result.region})
              </p>
              <div className="mt-2.5 space-y-2">
                {result.official_resources.map((res) => (
                  <a
                    key={res.name}
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--background-secondary)] px-3 py-2 text-xs hover:border-[var(--brand-blue)]"
                  >
                    <span className="font-medium text-[var(--text-primary)]">{res.name}</span>
                    <span className="inline-flex items-center gap-1 font-bold text-[var(--brand-mint)]">
                      {res.contact}
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SECTION D — WHAT REMAINS UNKNOWN? */}
      <div className="mt-5 rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-heading text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Info className="h-4 w-4 text-[var(--brand-blue-light)]" aria-hidden="true" />
            {t("limitationsHeading")}
          </h3>
          <button
            type="button"
            onClick={() => setShowTech((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-blue-light)] hover:underline"
          >
            {t("technicalDetailsToggle")}
            {showTech ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>

        <ul className="mt-2.5 space-y-1 text-xs text-[var(--text-secondary)]">
          {result.limitations.map((lim, i) => (
            <li key={i}>• {lim}</li>
          ))}
        </ul>

        {showTech && (
          <div className="mt-4 space-y-3 border-t border-[var(--border)] pt-4 text-xs text-[var(--text-secondary)]">
            {result.pii_detected.length > 0 && result.redacted_preview && (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--background-secondary)] p-3">
                <p className="flex items-center gap-1.5 font-semibold text-[var(--brand-mint)]">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("piiRedactedNotice")}
                </p>
                <p className="font-mono-tech mt-1 break-words">{result.redacted_preview}</p>
              </div>
            )}
            {result.url_details && (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--background-secondary)] p-3">
                <p className="font-semibold text-[var(--text-primary)]">{t("urlDetailsHeading")}</p>
                <p className="font-mono-tech mt-1 break-all">{result.url_details.normalized_url}</p>
              </div>
            )}
            {result.qr_details && (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--background-secondary)] p-3">
                <p className="font-semibold text-[var(--text-primary)]">{t("qrPreviewHeading")}</p>
                <p className="mt-1 break-all">{result.qr_details.preview_summary}</p>
                <p className="mt-1 text-[var(--text-muted)]">{result.qr_details.action_explanation}</p>
              </div>
            )}
            <p className="font-mono-tech text-[11px] text-[var(--text-muted)]">
              Engine v{result.engine_version} • Rules v{result.rule_version || "2.0.0"} •{" "}
              {result.source_availability.url_reputation_providers}
            </p>
          </div>
        )}
      </div>

      {/* SECTION E — RESULT ACTIONS */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-5">
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            data-testid="assessment-language-toggle"
            disabled={isSwitchingLang}
            onClick={() => onToggleLanguage(nextLang)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-interactive)] disabled:opacity-50"
          >
            <Languages className="h-4 w-4 text-[var(--brand-mint)]" aria-hidden="true" />
            {result.language === "en" ? t("explainInMalayalam") : t("explainInEnglish")}
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-interactive)]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            {t("checkAnother")}
          </button>

          <Link
            href="/assistant"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-interactive)]"
          >
            <Bot className="h-4 w-4 text-[var(--brand-blue-light)]" aria-hidden="true" />
            {t("askSaathiAi")}
          </Link>

          <button
            type="button"
            data-testid="save-assessment"
            onClick={handleSaveToVault}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--brand-mint)]/50 bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--brand-mint)] hover:bg-[var(--surface-interactive)]"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {vaultStatus === "UNLOCKED" ? "Save to Vault" : vaultStatus === "NOT_INITIALISED" ? "Create Vault to Save" : "Unlock Vault to Save"}
          </button>

          <button
            type="button"
            data-testid="delete-assessment"
            disabled={isDeleting}
            onClick={onDelete}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--risk-critical)]/40 bg-[var(--risk-critical-bg)] px-4 py-2 text-xs font-semibold text-[var(--risk-critical)] hover:opacity-90 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            {t("clearSubmittedData")}
          </button>
        </div>

        <Link
          href="/emergency"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--brand-orange)] px-5 py-2.5 text-sm font-bold text-[#050D20] hover:bg-[var(--brand-orange-light)]"
        >
          <LifeBuoy className="h-4 w-4" aria-hidden="true" />
          {t("emergencyCta")}
        </Link>
      </div>

      {savedBanner && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--brand-mint)]/40 bg-[var(--surface)] px-4 py-2.5 text-xs text-[var(--text-primary)]">
          <span>{savedBanner}</span>
          <Link
            href={vaultStatus === "UNLOCKED" ? "/history" : vaultStatus === "NOT_INITIALISED" ? "/vault/setup" : "/vault/unlock"}
            className="font-bold text-[var(--brand-mint)] hover:underline"
          >
            {vaultStatus === "UNLOCKED" ? "View Encrypted History →" : "Open Vault →"}
          </Link>
        </div>
      )}
    </section>
  );
}
