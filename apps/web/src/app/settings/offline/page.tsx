"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, RefreshCw, Trash2, Wifi, WifiOff } from "lucide-react";

export default function OfflineSettingsPage() {
  const [online, setOnline] = useState(true);
  const [swReady, setSwReady] = useState(false);
  const [usageText, setUsageText] = useState("Calculating...");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    setOnline(navigator.onLine);
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        setSwReady(Boolean(reg));
      });
    }
    if (navigator.storage?.estimate) {
      navigator.storage.estimate().then((est) => {
        const mb = ((est.usage || 0) / (1024 * 1024)).toFixed(2);
        setUsageText(`${mb} MB used`);
      });
    } else {
      setUsageText("Unavailable in this browser");
    }

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const handleRefreshShell = async () => {
    if (!("caches" in window)) return;
    const cache = await caches.open("cybersaathi-shell-v1");
    await cache.addAll(["/", "/emergency", "/privacy", "/privacy-check", "/before-you-pay"]);
    setStatusMsg("Offline shell resources refreshed. Your encrypted vault was not modified.");
  };

  const handleClearShellCache = async () => {
    if (!("caches" in window)) return;
    await caches.delete("cybersaathi-shell-v1");
    setStatusMsg("Cleared offline shell cache. Your encrypted vault records remain intact.");
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-heading text-2xl font-bold text-[var(--text-primary)]">
            Offline & PWA Readiness
          </h1>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-interactive)] px-3 py-1 text-xs font-bold text-[var(--brand-mint)]">
            {online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {online ? "Online" : "Offline"}
          </span>
        </div>

        {statusMsg && (
          <p className="mt-4 rounded-xl border border-[var(--brand-mint)]/40 bg-[var(--risk-low-bg)] px-4 py-2.5 text-xs text-[var(--risk-low)]">
            {statusMsg}
          </p>
        )}

        <div className="mt-6 space-y-3 text-sm">
          <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-4">
            <span className="text-[var(--text-secondary)]">Service Worker Shell</span>
            <span className="font-semibold text-[var(--brand-mint)]">
              {swReady ? "Registered" : "Not registered"}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-4">
            <span className="text-[var(--text-secondary)]">Offline Local Engine & Dictionaries</span>
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--brand-mint)]">
              <CheckCircle2 className="h-4 w-4" /> English & Malayalam Ready
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] p-4">
            <span className="text-[var(--text-secondary)]">Browser Storage Usage</span>
            <span className="font-mono-tech text-xs text-[var(--text-primary)]">{usageText}</span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleRefreshShell}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-blue)] px-4 py-2.5 text-xs font-bold text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Download / Refresh Offline Shell
          </button>
          <button
            type="button"
            onClick={handleClearShellCache}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-4 py-2.5 text-xs font-bold text-[var(--text-primary)]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Shell Cache
          </button>
        </div>

        <Link href="/settings/privacy" className="mt-6 inline-block text-xs font-semibold text-[var(--brand-mint)] hover:underline">
          ← Back to Privacy Control Centre
        </Link>
      </div>
    </div>
  );
}
