"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

export function Footer() {
  const t = useTranslations("footer");
  const tNav = useTranslations("nav");
  const tBrand = useTranslations("brand");

  return (
    <footer className="border-t border-[#E2E8F0] bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/images/logo-dark-bg.jpg"
              alt="CyberSaathi logo"
              className="h-10 w-10 rounded-xl object-cover"
            />
            <div>
              <p className="font-heading text-base font-bold text-[#0B1220]">
                {tBrand("name")} — <span className="font-medium text-[#0D9488]">{tBrand("primaryTagline")}</span>
              </p>
              <p className="text-xs text-[#475569] mt-0.5">{tBrand("secondaryTagline")}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-5 text-sm text-[#475569]">
            <Link href="/" className="hover:text-[#111827]">{tNav("home")}</Link>
            <Link href="/emergency" className="hover:text-[#111827]">{tNav("emergency")}</Link>
            <Link href="/privacy" className="hover:text-[#111827]">{tNav("privacy")}</Link>
          </div>
        </div>
        <p className="mt-6 border-t border-[#E2E8F0] pt-4 text-xs leading-relaxed text-[#475569]">
          {t("disclaimer")}
        </p>
        <p className="mt-2 text-xs text-[#475569]">{t("copyright")}</p>
      </div>
    </footer>
  );
}
