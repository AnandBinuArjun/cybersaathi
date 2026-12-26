"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { Bot, ExternalLink, Send } from "lucide-react";
import { sendAssistantMessage } from "@/lib/api";
import type { LanguageCode, RegionCode } from "@/lib/types";

type Mode = "quick_answer" | "explain_simply" | "step_by_step" | "technical";

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
  provider?: string;
  citations?: { id: string; title: string; organisation: string; official_url: string; verified_at: string }[];
}

export default function AssistantPage() {
  const locale = (useLocale() === "ml" ? "ml" : "en") as LanguageCode;
  const [mode, setMode] = useState<Mode>("explain_simply");
  const [region, setRegion] = useState<RegionCode>("IN");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const text = input.trim();
    setInput("");
    setError(null);
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setLoading(true);
    try {
      const res = await sendAssistantMessage(text, mode, locale, region, conversationId);
      setConversationId(res.conversation_id);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: res.reply,
          provider: res.provider,
          citations: res.citations,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reach Saathi AI.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#E2E8F0] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B1220] text-white">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-heading text-xl font-bold text-[#0B1220]">Saathi AI</h1>
              <p className="text-xs text-[#475569]">
                {locale === "ml"
                  ? "സൈബർ സുരക്ഷാ ചോദ്യങ്ങൾക്ക് ലളിതമായ മറുപടികൾ (OTP/പാസ്‌വേഡ് നൽകരുത്)"
                  : "Calm cybersecurity guidance. Never share passwords, OTPs, or PINs."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Response mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as Mode)}
              className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-1.5 text-xs font-semibold text-[#0B1220]"
            >
              <option value="quick_answer">Quick Answer</option>
              <option value="explain_simply">Explain Simply</option>
              <option value="step_by_step">Step-by-Step Help</option>
              <option value="technical">Technical Explanation</option>
            </select>
            <select
              aria-label="Region"
              value={region}
              onChange={(e) => setRegion(e.target.value as RegionCode)}
              className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-1.5 text-xs font-semibold text-[#0B1220]"
            >
              <option value="IN">India</option>
              <option value="GB">UK</option>
              <option value="AE">UAE</option>
            </select>
          </div>
        </div>

        <div className="mt-4 min-h-[260px] space-y-3">
          {messages.length === 0 && (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-4 text-sm text-[#475569]">
              {locale === "ml"
                ? "ഉദാഹരണം: 'പണം ലഭിക്കാൻ QR കോഡ് സ്കാൻ ചെയ്യേണ്ടതുണ്ടോ?' അല്ലെങ്കിൽ 'ഡിജിറ്റൽ അറസ്റ്റ് തട്ടിപ്പ് എന്താണ്?'"
                : "Try asking: 'Do I ever need to scan a QR code to receive money?' or 'What is a digital arrest scam?'"}
            </div>
          )}

          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`rounded-xl p-4 text-sm ${
                m.role === "user"
                  ? "ml-8 bg-[#0B1220] text-white"
                  : "mr-8 border border-[#E2E8F0] bg-[#F7F9FC] text-[#111827]"
              }`}
            >
              <p className="whitespace-pre-line leading-relaxed">{m.content}</p>
              {m.citations && m.citations.length > 0 && (
                <div className="mt-3 border-t border-[#E2E8F0] pt-2 text-xs text-[#475569]">
                  <span className="font-semibold">Verified sources:</span>
                  <ul className="mt-1 space-y-1">
                    {m.citations.map((c) => (
                      <li key={c.id}>
                        <a
                          href={c.official_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#2563EB] hover:underline"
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

        {error && (
          <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#DC2626]">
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
                : "Ask a cybersecurity question..."
            }
            className="flex-1 rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-4 py-2.5 text-sm text-[#111827] focus:border-[#2563EB] focus:bg-white focus:outline-none min-h-[44px]"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60 min-h-[44px]"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {loading ? "..." : "Send"}
          </button>
        </form>
      </div>
    </div>
  );
}
