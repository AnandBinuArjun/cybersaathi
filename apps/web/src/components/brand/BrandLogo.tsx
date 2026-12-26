"use client";

import Link from "next/link";

interface Props {
  showTagline?: boolean;
  tagline?: string;
}

export function BrandLogo({ showTagline = false, tagline }: Props) {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-3 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-mint)]"
    >
      <img
        src="/brand/cybersaathi-dark.jpg"
        alt="CyberSaathi Kingfisher logo"
        className="h-10 w-10 rounded-xl object-cover ring-1 ring-[var(--border)]"
      />
      <div className="flex flex-col">
        <span className="font-heading text-lg font-extrabold leading-none tracking-tight text-[var(--text-primary)]">
          Cyber<span className="text-[var(--brand-mint)] [data-theme='light']_&:text-[var(--brand-blue)]">Saathi</span>
        </span>
        {showTagline && tagline && (
          <span className="mt-1 hidden text-[11px] font-medium text-[var(--text-secondary)] sm:inline">
            {tagline}
          </span>
        )}
      </div>
    </Link>
  );
}
