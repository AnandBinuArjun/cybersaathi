import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, LifeBuoy } from "lucide-react";
import { fetchEmergencyCategories } from "@/lib/api";
import type { EmergencyCategory, LanguageCode } from "@/lib/types";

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
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-100 text-[#DC2626]">
          <LifeBuoy className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#0B1220] sm:text-3xl">
            {t("title")}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569] sm:text-base">
            {t("subtitle")}
          </p>
        </div>
      </div>

      {loadError ? (
        <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-[#DC2626]">
          Unable to load emergency categories from the API. Please ensure the CyberSaathi API server is running.
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/emergency/${cat.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 hover:border-[#2563EB] transition-colors"
            >
              <div>
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                    cat.urgency === "CRITICAL"
                      ? "bg-red-100 text-[#DC2626]"
                      : cat.urgency === "HIGH"
                      ? "bg-amber-100 text-[#B45309]"
                      : "bg-slate-100 text-[#475569]"
                  }`}
                >
                  {cat.urgency}
                </span>
                <h2 className="mt-3 font-heading text-base font-bold text-[#0B1220] group-hover:text-[#2563EB]">
                  {cat.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                  {cat.summary}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB]">
                Open checklist
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
