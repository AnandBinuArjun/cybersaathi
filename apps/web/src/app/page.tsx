import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LifeBuoy, Lock, SearchCheck } from "lucide-react";
import { ScamChecker } from "@/components/ScamChecker";

export default async function HomePage() {
  const tHero = await getTranslations("hero");
  const tSec = await getTranslations("sections");

  return (
    <div>
      {/* Hero Section with Embedded Functional Scam Checker */}
      <section className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#F7F9FC] px-3.5 py-1.5 text-xs font-medium text-[#0D9488]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tHero("privacyBadge")}</span>
            </div>

            <h1 className="mt-4 font-heading text-3xl font-bold tracking-tight text-[#0B1220] sm:text-5xl">
              {tHero("headline")}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#475569] sm:text-lg">
              {tHero("supporting")}
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href="#scam-checker"
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors min-h-[44px]"
              >
                <SearchCheck className="h-4 w-4" aria-hidden="true" />
                {tHero("primaryCta")}
              </a>
              <Link
                href="/emergency"
                className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-5 py-2.5 text-sm font-semibold text-[#DC2626] hover:bg-red-50 transition-colors min-h-[44px]"
              >
                <LifeBuoy className="h-4 w-4" aria-hidden="true" />
                {tHero("secondaryCta")}
              </Link>
            </div>
          </div>

          <div className="mt-8">
            <ScamChecker />
          </div>
        </div>
      </section>

      {/* How CyberSaathi Works */}
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <h2 className="font-heading text-2xl font-bold text-[#0B1220]">
          {tSec("howTitle")}
        </h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
            <h3 className="font-heading text-base font-bold text-[#0B1220]">
              {tSec("howStep1Title")}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              {tSec("howStep1Desc")}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
            <h3 className="font-heading text-base font-bold text-[#0B1220]">
              {tSec("howStep2Title")}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              {tSec("howStep2Desc")}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
            <h3 className="font-heading text-base font-bold text-[#0B1220]">
              {tSec("howStep3Title")}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              {tSec("howStep3Desc")}
            </p>
          </div>
        </div>
      </section>

      {/* Privacy by Design */}
      <section className="mx-auto max-w-5xl px-4 pb-14 sm:px-6">
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#0B1220] p-6 text-white sm:p-8">
          <h2 className="font-heading text-xl font-bold">{tSec("privacyTitle")}</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#CBD5E1]">
            {tSec("privacyDesc")}
          </p>
        </div>
      </section>
    </div>
  );
}
