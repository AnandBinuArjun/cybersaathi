"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { LifeBuoy, Menu, X } from "lucide-react";
import { useState } from "react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeSwitcher } from "./ThemeSwitcher";

export function Navbar() {
  const t = useTranslations("nav");
  const tBrand = useTranslations("brand");
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinks = [
    { href: "/#scam-checker", label: t("check"), active: pathname === "/" },
    { href: "/#how-it-works", label: t("howItWorks"), active: false },
    { href: "/assistant", label: t("assistant"), active: pathname === "/assistant" },
    { href: "/privacy", label: t("privacy"), active: pathname === "/privacy" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--background)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-[76px] max-w-[1280px] items-center justify-between px-4 sm:px-6">
        <BrandLogo showTagline tagline={tBrand("primaryTagline")} />

        <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`text-sm font-medium transition-colors duration-150 ${
                item.active
                  ? "text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <LanguageSwitcher />
          <ThemeSwitcher />
          <Link
            href="/emergency"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--brand-orange)] px-4 py-2 text-sm font-bold text-[#050D20] hover:bg-[var(--brand-orange-light)] transition-colors duration-150"
          >
            <LifeBuoy className="h-4 w-4" aria-hidden="true" />
            {t("emergency")}
          </Link>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <Link
            href="/emergency"
            aria-label={t("emergency")}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--brand-orange)] px-3 py-2 text-xs font-bold text-[#050D20]"
          >
            <LifeBuoy className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t("emergency")}</span>
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)]"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-5 lg:hidden">
          <div className="flex flex-col gap-3">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-base font-medium text-[var(--text-primary)] hover:bg-[var(--surface-interactive)]"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
              <LanguageSwitcher />
              <ThemeSwitcher />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
