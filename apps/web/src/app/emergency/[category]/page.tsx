import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft, ExternalLink, Phone } from "lucide-react";
import { fetchEmergencyGuide } from "@/lib/api";
import type { EmergencyGuide, LanguageCode, RegionCode } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const lang = await getLocale() === "ml" ? "ml" : "en";
  const guide = await fetchEmergencyGuide(category, "IN", lang).catch(() => null);
  if (!guide) return { robots: { index: false } };
  return { title: guide.title + " | CyberSaathi", description: guide.summary,
    alternates: { canonical: "/emergency/" + guide.slug } };
}

export const dynamic = "force-dynamic";

export default async function EmergencyGuidePage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ region?: string }>;
}) {
  const { category } = await params;
  const sp = await searchParams;
  const region: RegionCode =
    sp.region === "GB" || sp.region === "AE" ? sp.region : "IN";

  const t = await getTranslations("emergency");
  const locale = (await getLocale()) as LanguageCode;
  const language: LanguageCode = locale === "ml" ? "ml" : "en";

  let guide: EmergencyGuide | null = null;
  try {
    guide = await fetchEmergencyGuide(category, region, language);
  } catch {
    guide = null;
  }

  if (!guide) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <Link href="/emergency" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand-mint)]">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("backToAll")}
        </Link>
        <p className="mt-6 rounded-2xl border border-[var(--risk-critical)]/40 bg-[var(--risk-critical-bg)] p-5 text-sm text-[var(--risk-critical)]">
          Guide not found or API unavailable.
        </p>
      </div>
    );
  }

  const sectionOrder: (keyof EmergencyGuide["sections"])[] = [
    "immediate_actions",
    "account_protection",
    "evidence_preservation",
    "official_reporting",
    "follow_up",
    "prevention",
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/emergency" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand-mint)] [data-theme='light']_&:text-[var(--brand-blue)]">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("backToAll")}
        </Link>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-[var(--text-secondary)]">{t("selectRegion")}:</span>
          {(["IN", "GB", "AE"] as RegionCode[]).map((r) => (
            <Link
              key={r}
              href={`/emergency/${category}?region=${r}`}
              className={`rounded-xl px-3 py-1.5 font-bold border transition-colors ${
                region === r
                  ? "bg-[var(--brand-blue)] text-white border-[var(--brand-blue)]"
                  : "bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text-primary)]"
              }`}
            >
              {r}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-6 rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <span
          className="inline-block rounded-full px-3 py-1 text-xs font-bold"
          style={{ backgroundColor: "var(--risk-critical-bg)", color: "var(--risk-critical)" }}
        >
          {guide.urgency}
        </span>
        <h1 className="mt-3 font-heading text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
          {guide.title}
        </h1>
        <p className="mt-2 text-base text-[var(--text-secondary)]">{guide.summary}</p>
        <p className="mt-2 font-mono-tech text-xs text-[var(--text-muted)]">
          {t("lastVerified")}: {guide.last_verified}
        </p>

        <div className="mt-8 space-y-5">
          {sectionOrder.map((key) => (
            <section key={key} className="rounded-[18px] border border-[var(--border)] bg-[var(--background-secondary)] p-5">
              <h2 className="font-heading text-base font-bold text-[var(--text-primary)]">
                {t(`sections.${key}`)}
              </h2>
              <ul className="mt-3 space-y-2.5 text-base text-[var(--text-primary)]">
                {guide.sections[key].map((step, i) => (
                  <li key={i} className="leading-relaxed">• {step}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="mt-8 rounded-[18px] border border-[var(--border)] bg-[var(--surface-elevated)] p-5">
          <h2 className="font-heading text-base font-bold text-[var(--text-primary)]">
            {t("officialContacts")} ({guide.region})
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {guide.official_resources.map((res) => (
              <a
                key={res.name}
                href={res.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 hover:border-[var(--brand-blue)] transition-colors"
              >
                <span className="text-xs font-semibold text-[var(--text-primary)] flex items-center justify-between gap-1">
                  {res.name}
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                </span>
                <span className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--brand-mint)] [data-theme='light']_&:text-[var(--brand-blue)]">
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  {res.contact}
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
