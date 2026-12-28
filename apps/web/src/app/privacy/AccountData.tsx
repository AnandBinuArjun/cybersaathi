"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { request } from "@/lib/exchangeApi";

export function AccountData() {
  const t = useTranslations("account");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  async function run(remove: boolean) {
    if (busy || (remove && (!confirmed || !window.confirm(t("confirm"))))) return;
    setBusy(true);
    setStatus("");
    setConfirmed(false);
    try {
      if (remove) {
        const result = await request<{ deleted: boolean }>("/privacy/delete", "POST", { confirmation: "DELETE_APP_DATA" });
        if (!result.deleted) throw new Error();
        setStatus(t("done"));
      } else {
        const data = await request("/privacy/export", "POST");
        const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = "cybersaathi-private-export.json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setStatus(t("saved"));
      }
    } catch {
      setStatus(t("error"));
    } finally {
      setBusy(false);
    }
  }
  return <fieldset disabled={busy} className="mt-8 space-y-4 rounded-2xl border border-[var(--border)] p-5">
    <legend className="font-bold">{t("title")}</legend>
    <p>{t("info")}</p>
    <button type="button" className="rounded-xl border px-4 py-3" onClick={() => run(false)}>{t("download")}</button>
    <label className="block"><input type="checkbox" checked={confirmed}
      onChange={e => setConfirmed(e.target.checked)} /> {t("scope")}</label>
    <button type="button" className="rounded-xl border px-4 py-3 disabled:opacity-50"
      disabled={!confirmed} onClick={() => run(true)}>{t("remove")}</button>
    <p role="status">{status}</p>
  </fieldset>;
}
