"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { Bot, ExternalLink, Lock, Send } from "lucide-react";
import {
  generateLocalAssistantReply,
  type AssistantMode,
  type LocalCitation,
} from "@/lib/assistant/localAssistant";
import { sendAssistantMessage } from "@/lib/api";
import { redactSensitiveContentLocal } from "@/lib/localEngine/redaction";
import { usePrivacy } from "@/lib/privacy/PrivacyProvider";
import type { LanguageCode, RegionCode } from "@/lib/types";

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
  provider?: string;
  citations?: LocalCitation[];
}

const QUICK_PROMPTS_EN = [
  "What should I do now?",
  "I already shared an OTP",
  "I already sent money",
  "How can I verify the sender?",
];

const QUICK_PROMPTS_ML = [
  "ഞാൻ ഇപ്പോൾ എന്ത് ചെയ്യണം?",
  "ഞാൻ ഇതിനകം OTP പങ്കുവെച്ചു",
  "ഞാൻ ഇതിനകം പണം അയച്ചു",
];

export default function AssistantPage() {
  const locale = (useLocale() === "ml" ? "ml" : "en") as LanguageCode;
  const { mode: privacyMode, capabilities } = usePrivacy();

  const [assistantMode, setAssistantMode] = useState<AssistantMode>("explain_simply");
  const [region, setRegion] = useState<RegionCode>("IN");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [useCloudAi, setUseCloudAi] = useState(false);
  const [pendingCloudText, setPendingCloudText] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [error, setError] = useState<string | null>(null);

  const submitQuery = async (text: string, approvedCloud = false) => {
    if (!text.trim()) return;
    setError(null);

    if (useCloudAi && capabilities.cloudAiAssistance && !approvedCloud) {
      const { redacted } = redactSensitiveContentLocal(text);
      setPendingCloudText(redacted);
      return;
    }

    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setLoading(true);
    try {
      if (useCloudAi && capabilities.cloudAiAssistance && approvedCloud) {
        const res = await sendAssistantMessage(text, assistantMode, locale, region, undefined, privacyMode);
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: res.reply, provider: res.provider, citations: res.citations },
        ]);
      } else {
        const localRes = generateLocalAssistantReply(text, assistantMode, locale, region);
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: localRes.reply,
            provider: localRes.provider,
            citations: localRes.citations,
          },
        ]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reach assistant.");
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = input.trim();
    if (!t) return;
    setInput("");
    await submitQuery(t);
  };

  const quickPrompts = locale === "ml" ? QUICK_PROMPTS_ML : QUICK_PROMPTS_EN;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <div className="flex flex-col gap-3 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--surface-interactive)] text-[var(--brand-mint)]">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-heading text-xl font-bold text-[var(--text-primary)]">Saathi AI</h1>
              <p className="inline-flex items-center gap-1.5 text-xs text-[var(--brand-mint)]">
                <Lock className="h-3 w-3" aria-hidden="true" />
                {privacyMode === "PRIVATE"
                  ? "Private Mode: 100% Local Knowledge Assistant (zero network calls)"
                  : capabilities.cloudAiAssistance && useCloudAi
                  ? "Cloud Assisted Mode (external LLM)"
                  : "Local Knowledge Assistant"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Response mode"
              value={assistantMode}
              onChange={(e) => setAssistantMode(e.target.value as AssistantMode)}
              className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
            >
              <option value="quick_answer">Quick Answer</option>
              <option value="explain_simply">Explain Simply</option>
              <option value="step_by_step">Step-by-Step Help</option>
              <option value="technical">Technical</option>
            </select>
            <select
              aria-label="Region"
              value={region}
              onChange={(e) => setRegion(e.target.value as RegionCode)}
              className="rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
            >
              <option value="IN">India</option>
              <option value="GB">UK</option>
              <option value="AE">UAE</option>
            </select>
          </div>
        </div>

        {capabilities.cloudAiAssistance && (
          <label className="mt-3 inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={useCloudAi}
              onChange={(e) => setUseCloudAi(e.target.checked)}
            />
            Allow optional Cloud AI for this chat (outside E2EE boundary)
          </label>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {quickPrompts.map((qp) => (
            <button
              key={qp}
              type="button"
              onClick={() => submitQuery(qp)}
              className="rounded-full border border-[var(--border)] bg-[var(--background-secondary)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--brand-blue)]"
            >
              {qp}
            </button>
          ))}
        </div>

        <div className="mt-4 min-h-[240px] space-y-3">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`rounded-2xl p-4 text-sm ${
                m.role === "user"
                  ? "ml-8 bg-[var(--brand-blue)] text-white"
                  : "mr-8 border border-[var(--border)] bg-[var(--background-secondary)] text-[var(--text-primary)]"
              }`}
            >
              <p className="whitespace-pre-line leading-relaxed">{m.content}</p>
              {m.citations && m.citations.length > 0 && (
                <div className="mt-3 border-t border-[var(--border)] pt-2 text-xs text-[var(--text-secondary)]">
                  <span className="font-semibold">Verified sources:</span>
                  <ul className="mt-1 space-y-1">
                    {m.citations.map((c) => (
                      <li key={c.id}>
                        <a
                          href={c.official_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--brand-mint)] hover:underline"
                        >
                          {c.title} ({c.organisation})
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>

        {pendingCloudText !== null && (
          <div className="mt-4 space-y-3 rounded-2xl border border-[var(--brand-orange)]/50 bg-[var(--background-secondary)] p-4">
            <p className="text-xs font-bold text-[var(--brand-orange)]">
              Cloud AI Submission Approval (Outside E2EE)
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Sensitive details were masked locally. Review and edit the exact text to be sent to the configured AI provider:
            </p>
            <textarea
              rows={3}
              value={pendingCloudText}
              onChange={(e) => setPendingCloudText(e.target.value)}
              aria-label="Outgoing redacted text"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-xs text-[var(--text-primary)]"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  const approved = pendingCloudText;
                  setPendingCloudText(null);
                  await submitQuery(approved, true);
                }}
                className="rounded-xl bg-[var(--brand-blue)] px-4 py-2 text-xs font-bold text-white"
              >
                Approve & Send Redacted Text
              </button>
              <button
                type="button"
                onClick={() => setPendingCloudText(null)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs text-[var(--text-secondary)]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {error && (
          <p className="mt-3 rounded-xl border border-[var(--risk-critical)]/40 bg-[var(--risk-critical-bg)] px-3 py-2 text-xs text-[var(--risk-critical)]">
            {error}
          </p>
        )}

        <form onSubmit={handleSend} className="mt-4 flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              locale === "ml"
                ? "നിങ്ങളുടെ സംശയം ഇവിടെ ടൈപ്പ് ചെയ്യുക..."
                : "Ask a cybersecurity question (never share OTPs or passwords)..."
            }
            className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] px-4 py-2.5 text-sm text-[var(--text-primary)] min-h-[44px]"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-blue)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--brand-blue-hover)] disabled:opacity-60 min-h-[44px]"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {loading ? "..." : "Send"}
          </button>
        </form>
      </div>
    </div>
  );
}
