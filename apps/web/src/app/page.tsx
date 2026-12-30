import { SafetyTools } from "@/components/home/SafetyTools";
import { getTranslations } from "next-intl/server";
import { CheckCircle2 } from "lucide-react";
import { ScamChecker } from "@/components/scanner/ScamChecker";
import { HomepageSections } from "@/components/home/HomepageSections";

export const metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const tHero = await getTranslations("hero");

  return (
    <div>
      {/* Midnight Navy Atmospheric Hero with Embedded Signature Scam Checker */}
      <section className="cs-hero-atmosphere relative overflow-hidden border-b border-[var(--border)]">
        {/* Faint C-inspired SVG arcs */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 opacity-20"
          width="960"
          height="420"
          viewBox="0 0 960 420"
          fill="none"
        >
          <path
            d="M220 380 C120 260 150 90 320 40 C480 -10 660 50 740 180"
            stroke="#0757FF"
            strokeWidth="1.5"
          />
          <path
            d="M280 390 C190 280 220 130 370 85 C510 45 660 100 720 210"
            stroke="#24EACB"
            strokeOpacity="0.5"
            strokeWidth="1"
          />
        </svg>

        <div className="relative mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#24EACB]">
              {tHero("eyebrow")}
            </p>
            <h1
              className="mt-4 font-heading font-extrabold tracking-tight text-[#F8FAFF]"
              style={{ fontSize: "clamp(2.25rem, 5vw, 4.25rem)", lineHeight: 1.08 }}
            >
              {tHero("headlinePrefix")}
              <span className="text-[#24EACB]">{tHero("headlineHighlight")}</span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#A5B4CC] sm:text-lg">
              {tHero("supporting")}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold text-[#A5B4CC]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#24EACB]" aria-hidden="true" />
                {tHero("trustNoAccount")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#24EACB]" aria-hidden="true" />
                {tHero("trustClear")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#24EACB]" aria-hidden="true" />
                {tHero("trustBilingual")}
              </span>
            </div>
          </div>

          <div className="mt-8 sm:mt-10">
            <ScamChecker />
          </div>
        </div>
      </section>

      <SafetyTools />
      <HomepageSections />
    </div>
  );
}
