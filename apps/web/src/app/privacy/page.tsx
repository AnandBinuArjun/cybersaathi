import { getTranslations } from "next-intl/server";

export default async function PrivacyPage() {
  const t = await getTranslations("sections");
  const tFooter = await getTranslations("footer");

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
        <h1 className="font-heading text-2xl font-bold text-[#0B1220]">
          {t("privacyTitle")}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#475569]">
          {t("privacyDesc")}
        </p>

        <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#111827]">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-4">
            <h2 className="font-heading font-bold text-[#0B1220]">Anonymous Checks</h2>
            <p className="mt-1 text-[#475569]">
              You do not need an account to check a message, website link, or QR code.
              Anonymous assessments are held temporarily in memory with a cryptographic
              access token so you can switch languages or delete your result immediately.
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-4">
            <h2 className="font-heading font-bold text-[#0B1220]">Automatic PII Redaction</h2>
            <p className="mt-1 text-[#475569]">
              OTPs, card numbers, phone numbers, and email addresses are masked in
              previews and never logged.
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F7F9FC] p-4">
            <h2 className="font-heading font-bold text-[#0B1220]">Honest Risk Communication</h2>
            <p className="mt-1 text-[#475569]">{tFooter("disclaimer")}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
