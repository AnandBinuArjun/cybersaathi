"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { BrandLogo } from "@/components/brand/BrandLogo";

export function Footer() {
  const t = useTranslations("footer");
  const tNav = useTranslations("nav");
  const tBrand = useTranslations("brand");

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--background-secondary)]">
      <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <BrandLogo showTagline tagline={tBrand("primaryTagline")} />
            <p className="mt-2 text-xs text-[var(--text-secondary)]">
              {tBrand("secondaryTagline")}
            </p>
          </div>
          <div className="flex flex-wrap gap-6 text-sm font-medium text-[var(--text-secondary)]">
            <Link href="/" className="hover:text-[var(--text-primary)]">{tNav("home")}</Link>
            <Link href="/emergency" className="hover:text-[var(--text-primary)]">{tNav("emergency")}</Link>
            <Link href="/assistant" className="hover:text-[var(--text-primary)]">{tNav("assistant")}</Link>
            <a href="https://github.com/AnandBinuArjun/cybersaathi/issues" rel="noreferrer" className="hover:text-[var(--text-primary)]">{t("feedback")}</a>
            <Link href="/privacy" className="hover:text-[var(--text-primary)]">{tNav("privacy")}</Link>
          </div>
        </div>
        <p className="mt-8 border-t border-[var(--border)] pt-6 text-xs leading-relaxed text-[var(--text-muted)]">
          {t("disclaimer")}
        </p>
        <p className="mt-2 text-xs text-[var(--text-muted)]">{t("copyright")}</p>
      </div>
    </footer>
  );
}
