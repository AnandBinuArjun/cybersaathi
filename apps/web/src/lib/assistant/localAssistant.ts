import { redactSensitiveContentLocal } from "@/lib/localEngine/redaction";
import type { LanguageCode, RegionCode } from "@/lib/types";

export interface LocalCitation {
  id: string;
  title: string;
  organisation: string;
  official_url: string;
  verified_at: string;
}

interface KbArticle extends LocalCitation {
  country: RegionCode | "ALL";
  keywords: string[];
  en: string;
  ml: string;
}

const LOCAL_KB: KbArticle[] = [
  {
    id: "kb-in-upi-01",
    title: "UPI Collect & QR Code Payment Scams",
    organisation: "NPCI / RBI",
    official_url: "https://www.npci.org.in/what-we-do/upi/product-overview",
    verified_at: "2026-12-22",
    country: "IN",
    keywords: ["upi", "qr", "collect", "refund", "gpay", "phonepe", "paytm", "pin", "money"],
    en: "You never need to enter a UPI PIN or scan a QR code to receive money. Entering your UPI PIN always authorizes an outgoing payment from your account.",
    ml: "പണം ലഭിക്കാൻ ഒരിക്കലും UPI PIN നൽകുകയോ QR കോഡ് സ്കാൻ ചെയ്യുകയോ ചെയ്യേണ്ടതില്ല. PIN നൽകുന്നത് പണം അയക്കാൻ മാത്രമാണ്.",
  },
  {
    id: "kb-in-digital-arrest-01",
    title: "Digital Arrest & Police Impersonation",
    organisation: "I4C (cybercrime.gov.in)",
    official_url: "https://cybercrime.gov.in",
    verified_at: "2026-12-22",
    country: "IN",
    keywords: ["digital arrest", "police", "cbi", "customs", "trai", "warrant", "video call"],
    en: "Indian law enforcement agencies do not conduct 'digital arrests' over WhatsApp or video calls, and never demand money to settle a case. Report on 1930 or cybercrime.gov.in.",
    ml: "പോലീസോ സർക്കാരോ വീഡിയോ കോളിലൂടെ 'ഡിജിറ്റൽ അറസ്റ്റ്' നടത്തുകയോ പണം ആവശ്യപ്പെടുകയോ ചെയ്യില്ല. 1930-ൽ റിപ്പോർട്ട് ചെയ്യുക.",
  },
  {
    id: "kb-otp-01",
    title: "OTP & Account Takeover Protection",
    organisation: "CyberSaathi Safety Guide",
    official_url: "https://cybercrime.gov.in",
    verified_at: "2026-12-22",
    country: "ALL",
    keywords: ["otp", "shared", "password", "pin", "cvv", "bank", "account", "verify"],
    en: "If you shared an OTP or password: 1) Call your bank's official fraud helpline immediately to freeze transactions. 2) Change your password from the official app. 3) Log out of all active sessions.",
    ml: "നിങ്ങൾ OTP അല്ലെങ്കിൽ പാസ്‌വേഡ് പങ്കുവെച്ചിട്ടുണ്ടെങ്കിൽ: 1) ഉടൻ ബാങ്കിന്റെ ഔദ്യോഗിക ഫ്രോഡ് ഹെൽപ്പ്‌ലൈനിൽ വിളിക്കുക. 2) ഔദ്യോഗിക ആപ്പിലൂടെ പാസ്‌വേഡ് മാറ്റുക.",
  },
  {
    id: "kb-gb-phishing-01",
    title: "Phishing & Fraud Reporting (UK)",
    organisation: "NCSC UK / Action Fraud",
    official_url: "https://www.ncsc.gov.uk/collection/phishing-scams",
    verified_at: "2026-12-22",
    country: "GB",
    keywords: ["uk", "hmrc", "royal mail", "159", "7726", "phishing"],
    en: "Forward suspicious SMS messages to 7726 and emails to report@phishing.gov.uk. Call 159 for UK bank fraud.",
    ml: "യുകെയിൽ സംശയാസ്പദമായ SMS-കൾ 7726-ലേക്കും ഇമെയിലുകൾ report@phishing.gov.uk-ലേക്കും അയക്കുക.",
  },
  {
    id: "kb-ae-fraud-01",
    title: "Reporting Online Fraud (UAE)",
    organisation: "Dubai Police eCrime",
    official_url: "https://www.ecrime.ae",
    verified_at: "2026-12-22",
    country: "AE",
    keywords: ["uae", "dubai", "ecrime", "emirates post", "901"],
    en: "Report cybercrime in Dubai via eCrime (ecrime.ae) or 901, and in Abu Dhabi via Aman (800 2626).",
    ml: "യുഎഇയിൽ സൈബർ തട്ടിപ്പുകൾ Dubai Police eCrime (ecrime.ae) അല്ലെങ്കിൽ 901 വഴി റിപ്പോർട്ട് ചെയ്യുക.",
  },
];

export type AssistantMode = "quick_answer" | "explain_simply" | "step_by_step" | "technical";

export function generateLocalAssistantReply(
  userMessage: string,
  mode: AssistantMode,
  language: LanguageCode,
  region: RegionCode
): {
  reply: string;
  provider: "local_knowledge_assistant";
  piiRedacted: boolean;
  citations: LocalCitation[];
} {
  const { redacted, detected } = redactSensitiveContentLocal(userMessage);
  const q = redacted.toLowerCase();

  const scored = LOCAL_KB.map((art) => {
    let hits = art.keywords.filter((kw) => q.includes(kw)).length;
    if (art.country === region) hits += 1;
    return { hits, art };
  })
    .filter((x) => x.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 2);

  const citations: LocalCitation[] = scored.map(({ art }) => ({
    id: art.id,
    title: art.title,
    organisation: art.organisation,
    official_url: art.official_url,
    verified_at: art.verified_at,
  }));

  const top = scored[0]?.art;
  if (language === "ml") {
    const core = top
      ? top.ml
      : "സംശയാസ്പദമായ സന്ദേശങ്ങളിലോ ലിങ്കുകളിലോ ക്ലിക്ക് ചെയ്യുന്നതിന് മുമ്പ് ഔദ്യോഗിക ആപ്പ് വഴി ഉറപ്പുവരുത്തുക. OTP, PIN എന്നിവ ആരുമായും പങ്കുവെക്കരുത്.";
    return {
      reply: `സാത്തി AI (ഉപകരണത്തിലെ വിജ്ഞാന സഹായി — ഇന്റർനെറ്റ് ഉപയോഗിച്ചിട്ടില്ല):\n${core}`,
      provider: "local_knowledge_assistant",
      piiRedacted: detected.length > 0,
      citations,
    };
  }

  const prefix = "Saathi AI (Local Knowledge Assistant — processed on this device):";
  if (mode === "step_by_step") {
    const steps = [
      "1. Pause and do not click links or reply to the sender.",
      "2. Never share OTPs, PINs, passwords, or scan a QR code to 'receive' money.",
      "3. Verify independently using the official app or helpline.",
      top ? `4. ${top.organisation}: ${top.en}` : "4. Open 'I Need Help' (/emergency) if you already shared details or sent money.",
    ];
    return {
      reply: `${prefix}\n${steps.join("\n")}`,
      provider: "local_knowledge_assistant",
      piiRedacted: detected.length > 0,
      citations,
    };
  }

  return {
    reply: `${prefix} ${
      top
        ? top.en
        : "Verify unexpected requests through an official app or known phone number. Never share OTPs, PINs, or passwords."
    }`,
    provider: "local_knowledge_assistant",
    piiRedacted: detected.length > 0,
    citations,
  };
}
