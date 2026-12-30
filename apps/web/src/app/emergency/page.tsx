import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, LifeBuoy } from "lucide-react";
import { fetchEmergencyCategories } from "@/lib/api";
import type { EmergencyCategory, LanguageCode } from "@/lib/types";

export async function generateMetadata() {
  const t = await getTranslations("emergency");
  return { title: t("title") + " | CyberSaathi", alternates: { canonical: "/emergency" } };
}

export const dynamic = "force-dynamic";

export default async function EmergencyPage() {
  const t = await getTranslations("emergency");
  const locale = (await getLocale()) as LanguageCode;
  const language: LanguageCode = locale === "ml" ? "ml" : "en";

  let categories: EmergencyCategory[] = [];
  let loadError = false;
  try {
    categories = await fetchEmergencyCategories(language);
  } catch {
    loadError = true;
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--brand-orange)]/15 text-[var(--brand-orange)]">
          <LifeBuoy className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h1 className="font-heading text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-2 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)]">
            {t("subtitle")}
          </p>
        </div>
      </div>

      {loadError ? (
        <div className="mt-8 rounded-2xl border border-[var(--risk-critical)]/40 bg-[var(--risk-critical-bg)] p-5 text-sm text-[var(--risk-critical)]">
          Unable to load emergency categories from the API. Please ensure the CyberSaathi API server is running.
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/emergency/${cat.slug}`}
              className="group flex flex-col justify-between rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-6 hover:border-[var(--brand-orange)] transition-colors duration-150"
            >
              <div>
                <span
                  className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase"
                  style={{
                    backgroundColor:
                      cat.urgency === "CRITICAL"
                        ? "var(--risk-critical-bg)"
                        : cat.urgency === "HIGH"
                        ? "var(--risk-suspicious-bg)"
                        : "var(--surface-interactive)",
                    color:
                      cat.urgency === "CRITICAL"
                        ? "var(--risk-critical)"
                        : cat.urgency === "HIGH"
                        ? "var(--risk-suspicious)"
                        : "var(--text-secondary)",
                  }}
                >
                  {cat.urgency}
                </span>
                <h2 className="mt-3 font-heading text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--brand-orange)]">
                  {cat.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {cat.summary}
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--brand-mint)] [data-theme='light']_&:text-[var(--brand-blue)]">
                {t("openChecklist")}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
