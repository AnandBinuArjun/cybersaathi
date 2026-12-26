"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Globe } from "lucide-react";

export function LanguageSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations("nav");

  const switchLocale = (nextLocale: "en" | "ml") => {
    document.cookie = `cs_locale=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
    router.refresh();
  };

  return (
    <div
      className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1"
      role="group"
      aria-label={t("languageLabel")}
    >
      <Globe className="ml-1.5 h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
      <button
        type="button"
        onClick={() => switchLocale("en")}
        aria-pressed={locale === "en"}
        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors duration-150 ${
          locale === "en"
            ? "bg-[var(--brand-blue)] text-white"
            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => switchLocale("ml")}
        aria-pressed={locale === "ml"}
        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors duration-150 ${
          locale === "ml"
            ? "bg-[var(--brand-blue)] text-white"
            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        }`}
      >
        മലയാളം
      </button>
    </div>
  );
}
