"use client";

import Link from "next/link";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, CheckCircle2, ChevronDown, LifeBuoy, Lock } from "lucide-react";

const COMMON_SCAM_EXAMPLES = [
  {
    id: "banking",
    labelEn: "Banking & OTP fraud",
    labelMl: "ബാങ്കിംഗ് & OTP തട്ടിപ്പ്",
    example: "URGENT: Your bank KYC has expired. Your account will be blocked today. Share OTP: 482910 to verify.",
  },
  {
    id: "jobs",
    labelEn: "Fake job offers",
    labelMl: "വ്യാജ ജോലി വാഗ്ദാനങ്ങൾ",
    example: "Congratulations! Work from home part-time job. Earn Rs 5000 daily. Pay registration fee Rs 999.",
  },
  {
    id: "delivery",
    labelEn: "Delivery scams",
    labelMl: "ഡെലിവറി തട്ടിപ്പുകൾ",
    example: "Royal Mail: Your parcel delivery failed due to unpaid customs fee. Update address at http://royalmail-redelivery.xyz",
  },
  {
    id: "payment",
    labelEn: "Payment requests",
    labelMl: "വ്യാജ പെയ്മെന്റ് ആവശ്യങ്ങൾ",
    example: "Please pay Rs 2500 immediately via UPI to claim your cashback reward before midnight.",
  },
  {
    id: "govt",
    labelEn: "Government impersonation",
    labelMl: "സർക്കാർ / പോലീസ് ആൾമാറാട്ടം",
    example: "CBI Cyber Cell Notice: Your parcel was seized by customs. Join video call for digital arrest verification.",
  },
  {
    id: "investment",
    labelEn: "Investment scams",
    labelMl: "നിക്ഷേപ തട്ടിപ്പുകൾ",
    example: "Join our VIP trading group for guaranteed profit and risk-free investment returns.",
  },
];

const FAQ_ITEMS_EN = [
  {
    q: "Is CyberSaathi free?",
    a: "Yes. Checking suspicious messages, links, screenshots, and QR codes, as well as accessing emergency recovery guides, is free and requires no account.",
  },
  {
    q: "Do I need an account?",
    a: "No. You can run anonymous checks immediately without signing in.",
  },
  {
    q: "Can CyberSaathi guarantee a message is safe?",
    a: "No. CyberSaathi highlights observable risk indicators and limitations, and never guarantees that any message, website, or contact is 100% safe.",
  },
  {
    q: "What happens to my messages?",
    a: "Anonymous messages are evaluated transiently and are not retained as raw text. Sensitive details like OTPs and phone numbers are masked in previews, and you can delete your temporary result immediately.",
  },
  {
    q: "Can I check Malayalam messages?",
    a: "Yes. CyberSaathi supports English, Malayalam, Manglish, and mixed-language messages, and you can switch any result between English and Malayalam.",
  },
  {
    q: "What should I do after falling for a scam?",
    a: "Open the Emergency Centre ('I Need Help') immediately for step-by-step account protection, evidence preservation, and verified official helplines for India, the UK, and the UAE.",
  },
];

const FAQ_ITEMS_ML = [
  {
    q: "CyberSaathi സൗജന്യമാണോ?",
    a: "അതെ. സന്ദേശങ്ങൾ, ലിങ്കുകൾ, സ്ക്രീൻഷോട്ടുകൾ, QR കോഡുകൾ എന്നിവ പരിശോധിക്കുന്നതും അടിയന്തര സഹായ വിഭാഗവും പൂർണ്ണമായും സൗജന്യമാണ്.",
  },
  {
    q: "ഇതിനായി അക്കൗണ്ട് ഉണ്ടാക്കേണ്ടതുണ്ടോ?",
    a: "ഇല്ല. ലോഗിൻ ചെയ്യാതെ തന്നെ അജ്ഞാതമായി പരിശോധന നടത്താം.",
  },
  {
    q: "ഒരു സന്ദേശം 100% സുരക്ഷിതമാണെന്ന് CyberSaathi ഉറപ്പുനൽകുമോ?",
    a: "ഇല്ല. ലഭ്യമായ അപകട സൂചനകളും പരിമിതികളും മാത്രമാണ് CyberSaathi കാണിക്കുന്നത്; ഒന്നും 100% സുരക്ഷിതമാണെന്ന് ഉറപ്പുനൽകില്ല.",
  },
  {
    q: "ഞാൻ നൽകുന്ന സന്ദേശങ്ങൾക്ക് എന്ത് സംഭവിക്കും?",
    a: "അജ്ഞാത സന്ദേശങ്ങൾ താൽക്കാലികമായി പരിശോധിച്ച് ഉടൻ ഒഴിവാക്കുന്നു; യഥാർത്ഥ സന്ദേശങ്ങൾ സൂക്ഷിക്കില്ല. OTP, ഫോൺ നമ്പർ എന്നിവ മറച്ചുവെക്കുന്നു.",
  },
  {
    q: "മലയാളം സന്ദേശങ്ങൾ പരിശോധിക്കാൻ കഴിയുമോ?",
    a: "അതെ. മലയാളം, ഇംഗ്ലീഷ്, മംഗ്ലീഷ് സന്ദേശങ്ങൾ പരിശോധിക്കാനും ഫലം മലയാളത്തിൽ കാണാനും സാധിക്കും.",
  },
  {
    q: "തട്ടിപ്പിന് ഇരയായാൽ എന്ത് ചെയ്യണം?",
    a: "ഉടൻ തന്നെ 'സഹായം വേണം' (Emergency Centre) തുറന്ന് ബാങ്കിനെയും ഔദ്യോഗിക സൈബർ ഹെൽപ്പ്‌ലൈനിനെയും (ഉദാ. 1930) അറിയിക്കുക.",
  },
];

export function HomepageSections() {
  const t = useTranslations("home");
  const locale = useLocale();
  const [selectedScam, setSelectedScam] = useState(COMMON_SCAM_EXAMPLES[0]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const faqs = locale === "ml" ? FAQ_ITEMS_ML : FAQ_ITEMS_EN;

  const loadIntoScanner = (text: string) => {
    window.dispatchEvent(new CustomEvent("cs-load-example", { detail: { text } }));
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
      {/* SECTION 1 — HOW IT WORKS */}
      <section id="how-it-works" className="py-16 sm:py-24">
        <h2 className="font-heading text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          {t("howTitle")}
        </h2>
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          <div className="border-t-2 border-[var(--brand-blue)] pt-5">
            <h3 className="font-heading text-lg font-bold text-[var(--text-primary)]">
              {t("how1Title")}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              {t("how1Desc")}
            </p>
          </div>
          <div className="border-t-2 border-[var(--brand-mint)] pt-5">
            <h3 className="font-heading text-lg font-bold text-[var(--text-primary)]">
              {t("how2Title")}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              {t("how2Desc")}
            </p>
          </div>
          <div className="border-t-2 border-[var(--brand-orange)] pt-5">
            <h3 className="font-heading text-lg font-bold text-[var(--text-primary)]">
              {t("how3Title")}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              {t("how3Desc")}
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 2 — COMMON SCAMS */}
      <section className="border-t border-[var(--border)] py-16 sm:py-20">
        <h2 className="font-heading text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          {t("scamsTitle")}
        </h2>
        <p className="mt-2 text-base text-[var(--text-secondary)]">{t("scamsSubtitle")}</p>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="flex flex-wrap gap-2 lg:col-span-5 lg:flex-col">
            {COMMON_SCAM_EXAMPLES.map((item) => {
              const active = selectedScam.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedScam(item)}
                  className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors ${
                    active
                      ? "border-[var(--brand-blue)] bg-[var(--surface-interactive)] text-[var(--text-primary)]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span>{locale === "ml" ? item.labelMl : item.labelEn}</span>
                  <ArrowRight className="hidden h-4 w-4 lg:block" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          <div className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-6 lg:col-span-7 flex flex-col justify-between">
            <div>
              <span className="inline-block rounded-full bg-[var(--surface-interactive)] px-3 py-1 text-xs font-semibold text-[var(--brand-mint)]">
                {locale === "ml" ? selectedScam.labelMl : selectedScam.labelEn}
              </span>
              <p className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--background-secondary)] p-4 font-mono-tech text-sm leading-relaxed text-[var(--text-primary)]">
                {selectedScam.example}
              </p>
            </div>
            <div className="mt-6">
              <button
                type="button"
                onClick={() => loadIntoScanner(selectedScam.example)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--brand-blue)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-blue-hover)]"
              >
                {t("loadExample")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3 — BILINGUAL LANGUAGE SUPPORT */}
      <section className="border-t border-[var(--border)] py-16 sm:py-20">
        <div className="rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-7 sm:p-10">
          <p className="font-heading text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            {t("langTitle")}
          </p>
          <p className="mt-2 text-lg font-semibold text-[var(--brand-mint)] [data-theme='light']_&:text-[var(--brand-blue)]">
            നിങ്ങൾക്ക് മനസ്സിലാകുന്ന ഭാഷയിൽ സൈബർ സുരക്ഷ.
          </p>
          <p className="mt-3 max-w-2xl text-sm text-[var(--text-secondary)]">
            {t("langSubtitle")}
          </p>
        </div>
      </section>

      {/* SECTION 4 — EMERGENCY ASSISTANCE */}
      <section className="py-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-[28px] border border-[var(--brand-orange)]/40 bg-[var(--surface-elevated)] p-7 sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="font-heading text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
              {t("emergencyTitle")}
            </h2>
            <p className="mt-2 text-base text-[var(--text-secondary)]">{t("emergencyDesc")}</p>
          </div>
          <Link
            href="/emergency"
            className="inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-xl bg-[var(--brand-orange)] px-6 py-3 text-sm font-bold text-[#050D20] hover:bg-[var(--brand-orange-light)]"
          >
            <LifeBuoy className="h-4 w-4" aria-hidden="true" />
            {t("emergencyCta")}
          </Link>
        </div>
      </section>

      {/* SECTION 5 — PRIVACY EDITORIAL */}
      <section className="py-16 sm:py-20">
        <div className="flex flex-col gap-5 rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-7 sm:flex-row sm:items-center sm:p-10">
          <img
            src="/brand/cybersaathi-logo.png"
            alt="CyberSaathi"
            className="h-16 w-16 shrink-0 object-contain rounded-xl bg-[#050D20] p-1"
          />
          <div>
            <h2 className="font-heading text-2xl font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Lock className="h-5 w-5 text-[var(--brand-mint)]" aria-hidden="true" />
              {t("privacyTitle")}
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
              {t("privacyDesc")}
            </p>
            <ul className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                t("privacyHighlight1"),
                t("privacyHighlight2"),
                t("privacyHighlight3"),
                t("privacyHighlight4"),
                t("privacyHighlight5"),
                t("privacyHighlight6"),
                t("privacyHighlight7"),
              ].map((item) => (
                <li
                  key={item}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--brand-mint)]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* SECTION 6 — FAQ ACCORDION */}
      <section className="border-t border-[var(--border)] py-16 sm:py-20">
        <h2 className="font-heading text-3xl font-bold text-[var(--text-primary)]">
          {t("faqTitle")}
        </h2>
        <div className="mt-8 space-y-3 max-w-3xl">
          {faqs.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[var(--text-primary)]"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <p className="border-t border-[var(--border-subtle)] px-5 py-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
