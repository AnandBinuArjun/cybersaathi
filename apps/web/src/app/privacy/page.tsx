import { AccountData } from "./AccountData";
import { getTranslations } from "next-intl/server";
import { Lock } from "lucide-react";

export default async function PrivacyPage() {
  const t = await getTranslations("privacyPage");
  const tFooter = await getTranslations("footer");

  const local = process.env.NEXT_PUBLIC_LOCAL_ONLY === "1";
  const hosted = process.env.NEXT_PUBLIC_ACCOUNT_BACKEND === "supabase";
  const cards = [
    { title: t("card1Title"), desc: t("card1Desc") },
    { title: t("card2Title"), desc: t("card2Desc") },
    { title: t("card3Title"), desc: t("card3Desc") },
    { title: t("card4Title"), desc: t("card4Desc") },
    { title: t("card5Title"), desc: t("card5Desc") },
    { title: t("card6Title"), desc: t("card6Desc") },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-interactive)] px-3.5 py-1 text-xs font-semibold text-[var(--brand-mint)] [data-theme='light']_&:text-[var(--brand-blue)]">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>CyberSaathi Trust Centre</span>
        </div>

        <h1 className="mt-4 font-heading text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
          {t("title")}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
          {t("subtitle")}
        </p>

        <div className="mt-8 space-y-4">
          {(local || hosted ? cards.slice(0, 2) : cards).map((c) => (
            <div
              key={c.title}
              className="rounded-[18px] border border-[var(--border)] bg-[var(--background-secondary)] p-5"
            >
              <h2 className="font-heading text-base font-bold text-[var(--text-primary)]">
                {c.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                {c.desc}
              </p>
            </div>
          ))}
        </div>

        {hosted && !local && <p className="mt-6 text-sm leading-relaxed">{t("hostedNotice")}</p>}
        {local ? <p className="mt-6 text-sm leading-relaxed">{t("localNotice")}</p> : <AccountData />}
        <p className="mt-8 border-t border-[var(--border)] pt-5 text-xs leading-relaxed text-[var(--text-muted)]">
          {tFooter("disclaimer")}
        </p>
      </div>
    </div>
  );
}
