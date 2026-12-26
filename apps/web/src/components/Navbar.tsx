"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Globe, LifeBuoy, Menu, X } from "lucide-react";
import { useState } from "react";

export function Navbar() {
  const t = useTranslations("nav");
  const tBrand = useTranslations("brand");
  const locale = useLocale();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const switchLocale = (nextLocale: "en" | "ml") => {
    document.cookie = `cs_locale=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg">
          <img
            src="/images/logo-dark-bg.jpg"
            alt="CyberSaathi logo"
            className="h-9 w-9 rounded-xl object-cover"
          />
          <div className="flex flex-col">
            <span className="font-heading text-lg font-bold leading-none tracking-tight text-[#0B1220]">
              Cyber<span className="text-[#0D9488]">Saathi</span>
            </span>
            <span className="hidden sm:inline text-[11px] font-medium text-[#475569] mt-0.5">
              {tBrand("primaryTagline")}
            </span>
          </div>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
          <Link href="/" className="text-sm font-medium text-[#475569] hover:text-[#111827] transition-colors">
            {t("home")}
          </Link>
          <Link href="/#scam-checker" className="text-sm font-medium text-[#475569] hover:text-[#111827] transition-colors">
            {t("check")}
          </Link>
          <Link href="/assistant" className="text-sm font-medium text-[#475569] hover:text-[#111827] transition-colors">
            {t("assistant")}
          </Link>
          <Link href="/dashboard" className="text-sm font-medium text-[#475569] hover:text-[#111827] transition-colors">
            {t("dashboard")}
          </Link>
          <Link href="/privacy" className="text-sm font-medium text-[#475569] hover:text-[#111827] transition-colors">
            {t("privacy")}
          </Link>
          <Link
            href="/emergency"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#DC2626] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C] transition-colors min-h-[40px]"
          >
            <LifeBuoy className="h-4 w-4" aria-hidden="true" />
            {t("emergency")}
          </Link>

          <div className="flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-1" role="group" aria-label={t("languageLabel")}>
            <Globe className="ml-1.5 h-3.5 w-3.5 text-[#475569]" aria-hidden="true" />
            <button
              type="button"
              onClick={() => switchLocale("en")}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                locale === "en" ? "bg-white text-[#0B1220] shadow-xs" : "text-[#475569] hover:text-[#111827]"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => switchLocale("ml")}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                locale === "ml" ? "bg-white text-[#0B1220] shadow-xs" : "text-[#475569] hover:text-[#111827]"
              }`}
            >
              മലയാളം
            </button>
          </div>
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={() => switchLocale(locale === "en" ? "ml" : "en")}
            className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] px-3 py-2 text-xs font-semibold text-[#0B1220] min-h-[44px]"
          >
            {locale === "en" ? "മലയാളം" : "EN"}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E8F0] text-[#0B1220]"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-[#E2E8F0] bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link href="/" onClick={() => setMenuOpen(false)} className="py-2 text-sm font-medium text-[#111827]">
              {t("home")}
            </Link>
            <Link href="/#scam-checker" onClick={() => setMenuOpen(false)} className="py-2 text-sm font-medium text-[#111827]">
              {t("check")}
            </Link>
            <Link href="/privacy" onClick={() => setMenuOpen(false)} className="py-2 text-sm font-medium text-[#111827]">
              {t("privacy")}
            </Link>
            <Link
              href="/emergency"
              onClick={() => setMenuOpen(false)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-4 py-3 text-sm font-semibold text-white"
            >
              <LifeBuoy className="h-4 w-4" aria-hidden="true" />
              {t("emergency")}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
