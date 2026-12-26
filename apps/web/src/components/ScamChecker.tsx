"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import jsQR from "jsqr";
import {
  FileText,
  Globe,
  Image as ImageIcon,
  MessageSquare,
  QrCode,
  SearchCheck,
  Upload,
} from "lucide-react";
import {
  analyzeMessage,
  analyzeQr,
  analyzeUrl,
  deleteAssessment,
  fetchAssessment,
} from "@/lib/api";
import type { AssessmentResponse, LanguageCode, RegionCode } from "@/lib/types";
import { AssessmentResultCard } from "./AssessmentResultCard";

type CheckerTab = "message" | "url" | "qr" | "screenshot" | "document";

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

  const [loading, setLoading] = useState(false);
  const [switchingLang, setSwitchingLang] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clearedBanner, setClearedBanner] = useState(false);
  const [result, setResult] = useState<AssessmentResponse | null>(null);

  const tabs: { id: CheckerTab; label: string; icon: typeof MessageSquare }[] = [
    { id: "message", label: t("tabs.message"), icon: MessageSquare },
    { id: "url", label: t("tabs.url"), icon: Globe },
    { id: "qr", label: t("tabs.qr"), icon: QrCode },
    { id: "screenshot", label: t("tabs.screenshot"), icon: ImageIcon },
    { id: "document", label: t("tabs.document"), icon: FileText },
  ];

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setClearedBanner(false);

    if (activeTab === "screenshot" || activeTab === "document") {
      return;
    }

    const currentLang: LanguageCode = locale === "ml" ? "ml" : "en";
    setLoading(true);
    try {
      let data: AssessmentResponse;
      if (activeTab === "message") {
        if (!messageInput.trim()) {
          setError(tErr("emptyInput"));
          return;
        }
        data = await analyzeMessage(messageInput, currentLang, region);
      } else if (activeTab === "url") {
        if (!urlInput.trim()) {
          setError(tErr("emptyInput"));
          return;
        }
        data = await analyzeUrl(urlInput, currentLang, region);
      } else {
        if (!qrInput.trim()) {
          setError(tErr("emptyInput"));
          return;
        }
        data = await analyzeQr(qrInput, currentLang, region);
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
    setError(null);
  };

  const handleToggleResultLanguage = async (targetLang: LanguageCode) => {
    if (!result) return;
    setSwitchingLang(true);
    try {
      const updated = await fetchAssessment(result.assessment_id, result.access_token, targetLang);
      setResult(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : tErr("generic"));
    } finally {
      setSwitchingLang(false);
    }
  };

  const handleDeleteResult = async () => {
    if (!result) return;
    setDeleting(true);
    try {
      await deleteAssessment(result.assessment_id, result.access_token);
      setResult(null);
      handleClearInput();
      setClearedBanner(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : tErr("generic"));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div id="scam-checker" className="w-full">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm sm:p-6">
        {/* Tabs + Region Selector */}
        <div className="flex flex-col gap-3 border-b border-[#E2E8F0] pb-4 sm:flex-row sm:items-center sm:justify-between">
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
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors min-h-[40px] ${
                    selected
                      ? "bg-[#0B1220] text-white"
                      : "bg-[#F7F9FC] text-[#475569] hover:text-[#111827]"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="region-select" className="text-xs font-medium text-[#475569]">
              {t("regionLabel")}:
            </label>
            <select
              id="region-select"
              value={region}
              onChange={(e) => setRegion(e.target.value as RegionCode)}
              className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-2.5 py-1.5 text-xs font-semibold text-[#0B1220] min-h-[38px]"
            >
              <option value="IN">{t("regions.IN")}</option>
              <option value="GB">{t("regions.GB")}</option>
              <option value="AE">{t("regions.AE")}</option>
            </select>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="mt-4">
          {activeTab === "message" && (
            <div>
              <textarea
                rows={4}
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder={t("messagePlaceholder")}
                aria-label={t("tabs.message")}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-3.5 text-sm text-[#111827] placeholder:text-[#475569] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setMessageInput(
                      "URGENT: Your bank KYC has expired. Your account will be blocked within 2 hours. Update immediately at http://sbi-kyc-verify.xyz or share OTP."
                    )
                  }
                  className="text-xs font-medium text-[#2563EB] hover:underline"
                >
                  {t("sampleScamButton")}
                </button>
                <span className="text-xs text-[#E2E8F0]">|</span>
                <button
                  type="button"
                  onClick={() =>
                    setMessageInput("Hi, I reached home safely. Let us catch up tomorrow morning.")
                  }
                  className="text-xs font-medium text-[#0D9488] hover:underline"
                >
                  {t("sampleSafeButton")}
                </button>
              </div>
            </div>
          )}

          {activeTab === "url" && (
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder={t("urlPlaceholder")}
              aria-label={t("tabs.url")}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-4 py-3 text-sm text-[#111827] placeholder:text-[#475569] focus:border-[#2563EB] focus:bg-white focus:outline-none min-h-[48px]"
            />
          )}

          {activeTab === "qr" && (
            <div className="space-y-3">
              <textarea
                rows={3}
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder={t("qrPlaceholder")}
                aria-label={t("tabs.qr")}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-3.5 text-sm text-[#111827] placeholder:text-[#475569] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F7F9FC] px-4 py-2.5 text-xs font-semibold text-[#0B1220] hover:border-[#2563EB] min-h-[44px]">
                <Upload className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                {t("qrUploadLabel")}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleQrImageUpload}
                  className="sr-only"
                />
              </label>
              {qrDecodeMessage && (
                <p className="text-xs font-medium text-[#15803D]">{qrDecodeMessage}</p>
              )}
            </div>
          )}

          {(activeTab === "screenshot" || activeTab === "document") && (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-5 text-sm text-[#475569]">
              {t("stagedNotice")}
            </div>
          )}

          {error && (
            <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626]">
              {error}
            </p>
          )}

          {clearedBanner && (
            <p role="status" className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-[#15803D]">
              {tRes("clearedNotice")}
            </p>
          )}

          {activeTab !== "screenshot" && activeTab !== "document" && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleClearInput}
                className="rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-sm font-semibold text-[#475569] hover:text-[#111827] min-h-[44px]"
              >
                {t("clearButton")}
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors min-h-[44px]"
              >
                <SearchCheck className="h-4 w-4" aria-hidden="true" />
                {loading ? t("analyzing") : t("analyzeButton")}
              </button>
            </div>
          )}
        </form>
      </div>

      {result && (
        <AssessmentResultCard
          result={result}
          isSwitchingLang={switchingLang}
          isDeleting={deleting}
          onToggleLanguage={handleToggleResultLanguage}
          onDelete={handleDeleteResult}
        />
      )}
    </div>
  );
}
