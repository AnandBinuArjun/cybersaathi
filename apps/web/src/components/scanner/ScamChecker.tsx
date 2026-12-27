"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import jsQR from "jsqr";
import {
  ClipboardPaste,
  FileText,
  Globe,
  Image as ImageIcon,
  LifeBuoy,
  Link2,
  MessageSquare,
  QrCode,
  RotateCw,
  ScanSearch,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  evaluateMessageLocal,
  evaluateQrLocal,
  evaluateUrlLocal,
  switchLocalAssessmentLanguage,
} from "@/lib/localEngine/riskEngine";
import { runLocalBrowserOcr, validateOcrImage } from "@/lib/ocr/ocrService";
import type { AssessmentResponse, LanguageCode, RegionCode } from "@/lib/types";
import { KingfisherMark, type KingfisherState } from "@/components/brand/KingfisherMark";
import { AnalysisProgress } from "./AnalysisProgress";
import { AssessmentResultCard } from "@/components/assessment/AssessmentResultCard";

type CheckerTab = "message" | "url" | "screenshot" | "qr" | "document";

export function ScamChecker() {
  const t = useTranslations("checker");
  const tErr = useTranslations("errors");
  const tRes = useTranslations("results");
  const locale = useLocale() as LanguageCode;

  const [activeTab, setActiveTab] = useState<CheckerTab>("message");
  const [region, setRegion] = useState<RegionCode>("IN");
  const [messageInput, setMessageInput] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [qrInput, setQrInput] = useState("");
  const [qrDecodeMessage, setQrDecodeMessage] = useState<string | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [screenshotRotation, setScreenshotRotation] = useState(0);
  const [screenshotText, setScreenshotText] = useState("");
  const [screenshotNotice, setScreenshotNotice] = useState<string | null>(null);
  const [ocrProgress, setOcrProgress] = useState<number | null>(null);
  const [ocrLang, setOcrLang] = useState<"eng" | "mal" | "eng+mal">("eng");

  const [loading, setLoading] = useState(false);
  const [switchingLang, setSwitchingLang] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clearedBanner, setClearedBanner] = useState(false);
  const [result, setResult] = useState<AssessmentResponse | null>(null);

  // Listen for illustrative scam examples loaded from homepage sections
  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<{ text: string }>;
      if (custom.detail?.text) {
        setActiveTab("message");
        setMessageInput(custom.detail.text);
        setResult(null);
        setError(null);
        document.getElementById("scam-checker")?.scrollIntoView({ behavior: "smooth" });
      }
    };
    window.addEventListener("cs-load-example", handler);
    return () => window.removeEventListener("cs-load-example", handler);
  }, []);

  const tabs: { id: CheckerTab; label: string; icon: typeof MessageSquare; upcoming?: boolean }[] = [
    { id: "message", label: t("tabs.message"), icon: MessageSquare },
    { id: "url", label: t("tabs.url"), icon: Globe },
    { id: "screenshot", label: t("tabs.screenshot"), icon: ImageIcon },
    { id: "qr", label: t("tabs.qr"), icon: QrCode },
    { id: "document", label: t("tabs.document"), icon: FileText, upcoming: true },
  ];

  const hasCurrentInput =
    (activeTab === "message" && messageInput.trim().length > 0) ||
    (activeTab === "url" && urlInput.trim().length > 0) ||
    (activeTab === "qr" && qrInput.trim().length > 0) ||
    (activeTab === "screenshot" && screenshotText.trim().length > 0);

  let kingfisherState: KingfisherState = "idle";
  if (loading) kingfisherState = "analyzing";
  else if (error) kingfisherState = "error";
  else if (result) {
    kingfisherState =
      result.risk_level === "LOW_OBSERVED_RISK" ? "complete" : "warning";
  } else if (hasCurrentInput) {
    kingfisherState = "ready";
  }

  const handlePaste = async (target: "message" | "url") => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        if (target === "message") setMessageInput(text);
        else setUrlInput(text);
      }
    } catch {
      setError(t("clipboardBlocked"));
    }
  };

  const handleQrImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setQrDecodeMessage(null);

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(objectUrl);
        return;
      }
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height);
      URL.revokeObjectURL(objectUrl);
      if (code?.data) {
        setQrInput(code.data);
        setQrDecodeMessage(t("qrDecodedNotice"));
      } else {
        setError(t("qrDecodeError"));
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setError(t("qrDecodeError"));
    };
    img.src = objectUrl;
  };

  const handleScreenshotFile = async (file: File) => {
    setError(null);
    setScreenshotNotice(null);
    try {
      await validateOcrImage(file);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid image.");
      return;
    }

    if (screenshotPreview) {
      URL.revokeObjectURL(screenshotPreview);
    }
    setScreenshotPreview(URL.createObjectURL(file));
    setScreenshotRotation(0);
    setOcrProgress(0);
    try {
      const ocr = await runLocalBrowserOcr(file, ocrLang, (pct) => setOcrProgress(pct));
      setOcrProgress(null);
      if (ocr.text) {
        setScreenshotText(ocr.text);
        setScreenshotNotice(`Local browser OCR extracted text (${Math.round(ocr.confidence)}% recognition confidence). Review and mask sensitive details below.`);
      } else {
        setScreenshotNotice(t("screenshotManualHint"));
      }
    } catch {
      setOcrProgress(null);
      setScreenshotNotice(t("screenshotManualHint"));
    }
  };

  useEffect(() => {
    return () => {
      if (screenshotPreview) URL.revokeObjectURL(screenshotPreview);
    };
  }, [screenshotPreview]);

  const handleMaskScreenshotPii = () => {
    const masked = screenshotText
      .replace(/\b(otp|pin|code|cvv)\s*[:\-]?\s*\d{4,8}\b/gi, "$1 [OTP]")
      .replace(/\b\d{4}\s?\d{4}\s?\d{4}\b/g, "[AADHAAR]")
      .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, "[EMAIL]")
      .replace(/(?<!\d)(?:\+?\d{1,3}[-.\s]?)?\d{3,5}[-.\s]?\d{4}(?!\d)/g, "[PHONE]");
    setScreenshotText(masked);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setClearedBanner(false);
    if (activeTab === "document") return;

    const currentLang: LanguageCode = locale === "ml" ? "ml" : "en";
    setLoading(true);
    try {
      let data: AssessmentResponse;
      if (activeTab === "message") {
        if (!messageInput.trim()) {
          setError(tErr("emptyInput"));
          return;
        }
        data = evaluateMessageLocal(messageInput, currentLang, region);
      } else if (activeTab === "url") {
        if (!urlInput.trim()) {
          setError(tErr("emptyInput"));
          return;
        }
        data = evaluateUrlLocal(urlInput, currentLang, region);
      } else if (activeTab === "screenshot") {
        if (!screenshotText.trim()) {
          setError(tErr("emptyInput"));
          return;
        }
        data = evaluateMessageLocal(screenshotText, currentLang, region);
      } else {
        if (!qrInput.trim()) {
          setError(tErr("emptyInput"));
          return;
        }
        data = evaluateQrLocal(qrInput, currentLang, region);
      }
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : tErr("generic"));
    } finally {
      setLoading(false);
    }
  };

  const handleClearInput = () => {
    setMessageInput("");
    setUrlInput("");
    setQrInput("");
    setQrDecodeMessage(null);
    setScreenshotPreview(null);
    setScreenshotText("");
    setScreenshotNotice(null);
    setError(null);
  };

  const handleToggleResultLanguage = async (targetLang: LanguageCode) => {
    if (!result) return;
    setSwitchingLang(true);
    try {
      setResult(switchLocalAssessmentLanguage(result, targetLang));
    } finally {
      setSwitchingLang(false);
    }
  };

  const handleDeleteResult = async () => {
    if (!result) return;
    setDeleting(true);
    try {
      setResult(null);
      handleClearInput();
      setClearedBanner(true);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div id="scam-checker" className="mx-auto w-full max-w-[860px]">
      <div className="rounded-[24px] border border-[var(--border)] bg-[var(--surface-elevated)] p-5 shadow-xl shadow-black/20 sm:p-7">
        {/* Top Bar: Kingfisher Status + Segmented Tabs + Region */}
        <div className="flex flex-col gap-4 border-b border-[var(--border)] pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <KingfisherMark state={kingfisherState} size={42} />
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {t("workspaceLabel")}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="region-select" className="text-xs font-medium text-[var(--text-secondary)]">
                {t("regionLabel")}:
              </label>
              <select
                id="region-select"
                value={region}
                onChange={(e) => setRegion(e.target.value as RegionCode)}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] min-h-[38px]"
              >
                <option value="IN">{t("regions.IN")}</option>
                <option value="GB">{t("regions.GB")}</option>
                <option value="AE">{t("regions.AE")}</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Check type">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setError(null);
                  }}
                  className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors duration-150 ${
                    selected
                      ? "bg-[var(--brand-blue)] text-white shadow-sm"
                      : "bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--surface-interactive)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${selected ? "text-[var(--brand-mint)]" : ""}`}
                    aria-hidden="true"
                  />
                  <span>{tab.label}</span>
                  {tab.upcoming && (
                    <span className="rounded-full bg-[var(--surface-interactive)] px-2 py-0.5 text-[10px] font-bold text-[var(--text-muted)]">
                      {t("upcomingBadge")}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="mt-5">
          {activeTab === "message" && (
            <div>
              <textarea
                rows={5}
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder={t("messagePlaceholder")}
                aria-label={t("tabs.message")}
                className="w-full rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-4 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--brand-blue)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-blue)]/30"
              />
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handlePaste("message")}
                    className="inline-flex items-center gap-1.5 font-semibold text-[var(--brand-mint)] hover:underline"
                  >
                    <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("pasteButton")}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setMessageInput(
                        "URGENT: Your bank KYC has expired. Your account will be blocked within 2 hours. Update immediately at http://sbi-kyc-verify.xyz or share OTP."
                      )
                    }
                    className="inline-flex items-center gap-1 font-medium text-[var(--brand-blue-light)] hover:underline"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("sampleScamButton")}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setMessageInput("Hi, I reached home safely. Let us catch up tomorrow morning.")
                    }
                    className="font-medium text-[var(--text-secondary)] hover:underline"
                  >
                    {t("sampleSafeButton")}
                  </button>
                </div>
                <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                  {messageInput.length} / 10000
                </span>
              </div>
            </div>
          )}

          {activeTab === "url" && (
            <div className="space-y-2.5">
              <div className="relative flex items-center">
                <Link2 className="pointer-events-none absolute left-4 h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder={t("urlPlaceholder")}
                  aria-label={t("tabs.url")}
                  className="w-full rounded-[14px] border border-[var(--border)] bg-[var(--surface)] py-3.5 pl-11 pr-24 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--brand-blue)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-blue)]/30"
                />
                <button
                  type="button"
                  onClick={() => handlePaste("url")}
                  className="absolute right-2 rounded-lg bg-[var(--surface-interactive)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
                >
                  {t("pasteButton")}
                </button>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">{t("urlPrivacyNote")}</p>
            </div>
          )}

          {activeTab === "screenshot" && (
            <div className="space-y-3">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-[14px] border border-dashed border-[var(--border)] bg-[var(--surface)] p-6 text-center hover:border-[var(--brand-blue)] transition-colors">
                <Upload className="h-5 w-5 text-[var(--brand-mint)]" aria-hidden="true" />
                <span className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
                  {t("screenshotUploadLabel")}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleScreenshotFile(f);
                  }}
                  className="sr-only"
                />
              </label>

              {screenshotPreview && (
                <div className="flex items-center justify-between rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-3">
                  <img
                    src={screenshotPreview}
                    alt="Uploaded screenshot preview"
                    style={{ transform: `rotate(${screenshotRotation}deg)` }}
                    className="max-h-40 rounded-lg object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => setScreenshotRotation((r) => (r + 90) % 360)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-interactive)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("rotateButton")}
                  </button>
                </div>
              )}

              {screenshotNotice && (
                <p className="text-xs text-[var(--text-secondary)]">{screenshotNotice}</p>
              )}

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label htmlFor="ocr-lang-select" className="text-[var(--text-secondary)]">OCR Language:</label>
                <select
                  id="ocr-lang-select"
                  value={ocrLang}
                  onChange={(e) => setOcrLang(e.target.value as "eng" | "mal" | "eng+mal")}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs text-[var(--text-primary)]"
                >
                  <option value="eng">English</option>
                  <option value="mal">Malayalam</option>
                  <option value="eng+mal">English + Malayalam</option>
                </select>
                {ocrProgress !== null && (
                  <span className="font-semibold text-[var(--brand-mint)]">
                    Extracting locally: {ocrProgress}%
                  </span>
                )}
              </div>

              <textarea
                rows={3}
                value={screenshotText}
                onChange={(e) => setScreenshotText(e.target.value)}
                placeholder={t("screenshotTextPlaceholder")}
                aria-label={t("tabs.screenshot")}
                className="w-full rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-3.5 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--brand-blue)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleMaskScreenshotPii}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--brand-mint)] hover:bg-[var(--surface-interactive)]"
              >
                {t("maskPiiButton")}
              </button>
            </div>
          )}

          {activeTab === "qr" && (
            <div className="space-y-3">
              <textarea
                rows={3}
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder={t("qrPlaceholder")}
                aria-label={t("tabs.qr")}
                className="w-full rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-3.5 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--brand-blue)] focus:outline-none"
              />
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--brand-blue)]">
                <Upload className="h-4 w-4 text-[var(--brand-mint)]" aria-hidden="true" />
                {t("qrUploadLabel")}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleQrImageUpload}
                  className="sr-only"
                />
              </label>
              {qrDecodeMessage && (
                <p className="text-xs font-medium text-[var(--risk-low)]">{qrDecodeMessage}</p>
              )}
            </div>
          )}

          {activeTab === "document" && (
            <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-5 text-sm text-[var(--text-secondary)]">
              {t("stagedNotice")}
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-[var(--risk-critical)]/40 bg-[var(--risk-critical-bg)] px-4 py-3 text-xs font-medium text-[var(--risk-critical)]"
            >
              {error}
            </p>
          )}

          {clearedBanner && (
            <p
              role="status"
              className="mt-4 rounded-xl border border-[var(--risk-low)]/40 bg-[var(--risk-low-bg)] px-4 py-3 text-xs font-medium text-[var(--risk-low)]"
            >
              {tRes("clearedNotice")}
            </p>
          )}

          {activeTab !== "document" && (
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={handleClearInput}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                {t("clearButton")}
              </button>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex h-[54px] items-center justify-center gap-2 rounded-xl bg-[var(--brand-blue)] px-7 text-base font-bold text-white shadow-lg shadow-[var(--brand-blue)]/25 hover:bg-[var(--brand-blue-hover)] disabled:opacity-60 transition-colors duration-150"
              >
                <ScanSearch className="h-5 w-5" aria-hidden="true" />
                {loading ? t("analyzing") : t("analyzeButton")}
              </button>
            </div>
          )}
        </form>

        {loading && (
          <AnalysisProgress
            stages={[t("loadingStage1"), t("loadingStage2"), t("loadingStage3")]}
          />
        )}

        {/* Privacy & Emergency Footer inside Scanner */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs">
          <Link href="/privacy" className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline-offset-4 hover:underline">
            {t("privacyLink")}
          </Link>
          <Link
            href="/emergency"
            className="inline-flex items-center gap-1.5 font-semibold text-[var(--brand-orange)] hover:underline"
          >
            <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
            {t("alreadyClickedHelp")}
          </Link>
        </div>
      </div>

      {result && (
        <AssessmentResultCard
          result={result}
          isSwitchingLang={switchingLang}
          isDeleting={deleting}
          onToggleLanguage={handleToggleResultLanguage}
          onDelete={handleDeleteResult}
          onReset={handleClearInput}
        />
      )}
    </div>
  );
}
