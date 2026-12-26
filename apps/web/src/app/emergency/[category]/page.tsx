import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { fetchEmergencyGuide } from "@/lib/api";
import type { EmergencyGuide, LanguageCode, RegionCode } from "@/lib/types";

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
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <Link href="/emergency" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB]">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("backToAll")}
        </Link>
        <p className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-[#DC2626]">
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
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/emergency" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB]">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("backToAll")}
        </Link>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#475569]">{t("selectRegion")}:</span>
          {(["IN", "GB", "AE"] as RegionCode[]).map((r) => (
            <Link
              key={r}
              href={`/emergency/${category}?region=${r}`}
              className={`rounded-lg px-3 py-1.5 font-semibold border ${
                region === r
                  ? "bg-[#0B1220] text-white border-[#0B1220]"
                  : "bg-white text-[#475569] border-[#E2E8F0]"
              }`}
            >
              {r}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-6">
        <span className="inline-block rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-[#DC2626]">
          {guide.urgency}
        </span>
        <h1 className="mt-3 font-heading text-2xl font-bold text-[#0B1220]">
          {guide.title}
        </h1>
        <p className="mt-2 text-sm text-[#475569]">{guide.summary}</p>
        <p className="mt-2 text-xs text-[#475569]">
          {t("lastVerified")}: {guide.last_verified}
        </p>

        <div className="mt-6 space-y-5">
          {sectionOrder.map((key) => (
            <section key={key} className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-4">
              <h2 className="font-heading text-sm font-bold text-[#0B1220]">
                {t(`sections.${key}`)}
              </h2>
              <ul className="mt-2.5 space-y-2 text-sm text-[#111827]">
                {guide.sections[key].map((step, i) => (
                  <li key={i} className="leading-relaxed">• {step}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="mt-6 rounded-xl border border-[#E2E8F0] p-4">
          <h2 className="font-heading text-sm font-bold text-[#0B1220]">
            {t("officialContacts")} ({guide.region})
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {guide.official_resources.map((res) => (
              <a
                key={res.name}
                href={res.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-3 hover:border-[#2563EB]"
              >
                <span className="text-xs font-semibold text-[#0B1220] flex items-center justify-between gap-1">
                  {res.name}
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#475569]" aria-hidden="true" />
                </span>
                <span className="mt-1 text-sm font-bold text-[#2563EB]">{res.contact}</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
