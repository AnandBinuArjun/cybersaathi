import type {
  AssessmentResponse,
  ConfidenceLevel,
  Indicator,
  LanguageCode,
  OfficialResource,
  RegionCode,
  RiskLevel,
} from "@/lib/types";
import { analyseSentenceContext } from "./contextAnalyser";
import { detectLanguage } from "./languageDetector";
import { normalizeText, splitSentences } from "./normalisation";
import { analyzeQrPayloadLocal } from "./qrChecker";
import { redactSensitiveContentLocal } from "./redaction";
import { analyzeUrlStructureLocal, type LocalFinding } from "./urlChecker";

const OFFICIAL_RESOURCES: Record<RegionCode, OfficialResource[]> = {
  IN: [
    { name: "National Cyber Crime Helpline (India)", contact: "1930", url: "https://cybercrime.gov.in", region: "IN" },
    { name: "National Cyber Crime Reporting Portal", contact: "cybercrime.gov.in", url: "https://cybercrime.gov.in", region: "IN" },
    { name: "Chakshu / Sanchar Saathi", contact: "sancharsaathi.gov.in", url: "https://sancharsaathi.gov.in", region: "IN" },
  ],
  GB: [
    { name: "Report Fraud (England, Wales, Northern Ireland)", contact: "0300 123 2040 · Scotland: Police Scotland 101", url: "https://www.reportfraud.police.uk", region: "GB" },
    { name: "NCSC UK Phishing Report", contact: "report@phishing.gov.uk", url: "https://www.ncsc.gov.uk/collection/phishing-scams", region: "GB" },
    { name: "Stop Scams UK", contact: "159 / 999 emergency", url: "https://stopscamsuk.org.uk/159", region: "GB" },
  ],
  AE: [
    { name: "Dubai Police eCrime", contact: "901 / 999 emergency", url: "https://www.ecrime.ae", region: "AE" },
    { name: "Abu Dhabi Police Aman", contact: "800 2626", url: "https://www.adpolice.gov.ae", region: "AE" },
    { name: "UAE TDRA", contact: "800 12", url: "https://tdra.gov.ae", region: "AE" },
  ],
};

interface RuleHit extends LocalFinding {
  group: string;
  category: string;
  weight: number;
}

const URL_IN_TEXT_RE = /(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+)/gi;

function buildSummary(risk: RiskLevel, language: LanguageCode): string {
  const en: Record<RiskLevel, string> = {
    CRITICAL: "Critical warning: This submission contains strong indicators commonly seen in active scams or account-takeover attempts.",
    HIGH: "High risk: Multiple scam indicators were detected. Do not click links, share codes, or send money.",
    SUSPICIOUS: "Suspicious: Some warning signs were found. Verify independently through an official channel before acting.",
    CAUTION: "Caution: Minor risk signals were observed, or a link/payment destination could not be independently verified.",
    LOW_OBSERVED_RISK: "Low observed risk: No common scam patterns were matched by our local rules, but CyberSaathi cannot guarantee safety.",
    INSUFFICIENT_INFO: "Insufficient information: There is not enough detail to assess this submission reliably.",
  };
  const ml: Record<RiskLevel, string> = {
    CRITICAL: "ഗുരുതരമായ മുന്നറിയിപ്പ്: തട്ടിപ്പുകളിലോ അക്കൗണ്ട് ഹാക്കിംഗിലോ സാധാരണയായി കാണുന്ന ശക്തമായ ലക്ഷണങ്ങൾ ഇതിൽ ഉണ്ട്.",
    HIGH: "ഉയർന്ന അപകടസാധ്യത: ഒന്നിലധികം തട്ടിപ്പ് ലക്ഷണങ്ങൾ കണ്ടെത്തി. ലിങ്കുകളിൽ ക്ലിക്ക് ചെയ്യുകയോ പണം/OTP നൽകുകയോ ചെയ്യരുത്.",
    SUSPICIOUS: "സംശയാസ്പദം: ചില അപകട സൂചനകൾ കണ്ടെത്തിയിട്ടുണ്ട്. നടപടിയെടുക്കുന്നതിന് മുമ്പ് ഔദ്യോഗിക മാർഗ്ഗങ്ങളിലൂടെ ഉറപ്പുവരുത്തുക.",
    CAUTION: "ജാഗ്രത: ചില സംശയാസ്പദമായ ഘടകങ്ങൾ ഉണ്ട്, അല്ലെങ്കിൽ ഉറവിടം സ്വതന്ത്രമായി സ്ഥിരീകരിക്കാൻ കഴിഞ്ഞില്ല.",
    LOW_OBSERVED_RISK: "കുറഞ്ഞ അപകടസാധ്യത: സാധാരണ തട്ടിപ്പ് ലക്ഷണങ്ങളൊന്നും കണ്ടെത്തിയില്ല; എങ്കിലും ഇത് പൂർണ്ണമായും സുരക്ഷിതമാണെന്ന് ഉറപ്പുനൽകാനാവില്ല.",
    INSUFFICIENT_INFO: "വിവരങ്ങൾ അപര്യാപ്തം: ഇത് കൃത്യമായി വിലയിരുത്താൻ ആവശ്യമായ വിവരങ്ങൾ ലഭ്യമല്ല.",
  };
  return language === "ml" ? ml[risk] : en[risk];
}

function buildActions(risk: RiskLevel, language: LanguageCode): { rec: string[]; avoid: string[] } {
  const isRisky = risk === "CRITICAL" || risk === "HIGH" || risk === "SUSPICIOUS";
  if (language === "ml") {
    return isRisky
      ? {
          rec: [
            "പരിചിതമായ ഔദ്യോഗിക ആപ്പ് അല്ലെങ്കിൽ വെബ്സൈറ്റ് വഴി മാത്രം വിവരങ്ങൾ പരിശോധിക്കുക.",
            "സന്ദേശം അയച്ചയാളെ ബ്ലോക്ക് ചെയ്യുകയോ അവഗണിക്കുകയോ ചെയ്യുക.",
            "നിങ്ങൾ ഇതിനകം പണമോ OTP-യോ നൽകിയിട്ടുണ്ടെങ്കിൽ 'സഹായം വേണം' വിഭാഗം തുറക്കുക.",
          ],
          avoid: [
            "സന്ദേശത്തിലെ ലിങ്കുകളിൽ ക്ലിക്ക് ചെയ്യരുത്.",
            "OTP, PIN, പാസ്‌വേഡ് എന്നിവ ഒരിക്കലും പങ്കുവെക്കരുത്.",
            "AnyDesk പോലുള്ള റിമോട്ട് ആക്സസ് ആപ്പുകൾ ഇൻസ്റ്റാൾ ചെയ്യരുത്.",
          ],
        }
      : {
          rec: [
            "അയച്ചയാളുടെ ഐഡന്റിറ്റി സ്വതന്ത്രമായി ഉറപ്പുവരുത്തുക.",
            "സംശയമുണ്ടെങ്കിൽ ഔദ്യോഗിക കസ്റ്റമർ കെയർ നമ്പറിൽ ബന്ധപ്പെടുക.",
          ],
          avoid: ["ഉറപ്പില്ലാതെ പണം അയക്കുകയോ വ്യക്തിഗത വിവരങ്ങൾ നൽകുകയോ ചെയ്യരുത്."],
        };
  }
  return isRisky
    ? {
        rec: [
          "Verify the request independently using the official app, website, or a known phone number.",
          "Stop replying to the sender and keep screenshots if you need to report it.",
          "If you already shared an OTP or sent money, open the Emergency Centre ('I Need Help') immediately.",
        ],
        avoid: [
          "Do not click any links or call phone numbers listed inside the suspicious message.",
          "Do not share OTPs, PINs, passwords, or card details.",
          "Do not install remote screen-sharing apps (such as AnyDesk or TeamViewer).",
        ],
      }
    : {
        rec: [
          "Confirm the sender's identity through a trusted, independent channel before taking action.",
          "Double-check the website address carefully before entering any personal details.",
        ],
        avoid: ["Never share sensitive codes or send money based solely on an unsolicited message."],
      };
}

function buildLimitations(language: LanguageCode): string[] {
  return language === "ml"
    ? [
        "ഈ പരിശോധന പൂർണ്ണമായും നിങ്ങളുടെ ഉപകരണത്തിൽ (Local-Only) ആണ് നടന്നത്; സന്ദേശം സെർവറിലേക്ക് അയച്ചിട്ടില്ല.",
        "അയച്ചയാളുടെ യഥാർത്ഥ ഐഡന്റിറ്റിയോ തത്സമയ URL റെപ്യൂട്ടേഷനോ പരിശോധിച്ചിട്ടില്ല.",
        "ഏതെങ്കിലും സന്ദേശമോ വെബ്സൈറ്റോ 100% സുരക്ഷിതമാണെന്ന് CyberSaathi ഒരിക്കലും ഉറപ്പുനൽകുന്നില്ല.",
      ]
    : [
        "Processed entirely on your device (local-only). Nothing was sent to CyberSaathi servers or third parties.",
        "Sender identity and live external URL reputation were not checked.",
        "CyberSaathi never guarantees that any message, link, or contact is safe.",
      ];
}

function scoreToRisk(score: number, hasCritical: boolean, len: number): RiskLevel {
  if (len < 6 && score === 0) return "INSUFFICIENT_INFO";
  if (hasCritical || score >= 65) return "CRITICAL";
  if (score >= 40) return "HIGH";
  if (score >= 20) return "SUSPICIOUS";
  if (score >= 10) return "CAUTION";
  return "LOW_OBSERVED_RISK";
}

function assessConfidence(indicators: Indicator[], counterCount: number, len: number): ConfidenceLevel {
  if (len < 10 && indicators.length === 0) return "LOW";
  if (indicators.length >= 2 && counterCount === 0) return "MODERATE";
  if (indicators.length === 1 && len >= 25 && counterCount === 0) return "MODERATE";
  return "LOW";
}

export function evaluateMessageLocal(
  text: string,
  language: LanguageCode,
  region: RegionCode
): AssessmentResponse & { _localRuleHits?: RuleHit[] } {
  const normalized = normalizeText(text);
  const detectedLang = detectLanguage(normalized);
  const { redacted, detected: piiDetected } = redactSensitiveContentLocal(normalized);
  const sentences = splitSentences(normalized);

  const rawHits: RuleHit[] = [];
  const counterCodes: string[] = [];

  for (const sentence of sentences) {
    const ctx = analyseSentenceContext(sentence);
    if (ctx.isProtectiveAdvice && !counterCodes.includes("PROTECTIVE_ADVICE")) {
      counterCodes.push("PROTECTIVE_ADVICE");
    }
    if (ctx.isInformationalOtp && !counterCodes.includes("INFORMATIONAL_OTP")) {
      counterCodes.push("INFORMATIONAL_OTP");
    }

    if (!ctx.isProtectiveAdvice && !/(?:\b(?:do not|don't|never|avoid|beware of)\b|ചെയ്യരുത്|അയക്കരുത്|നൽകരുത്|വേണ്ട|ചെയ്യല്ലേ|cheyyaruth|ayakkaruth)/i.test(sentence)) {
      if (!/\b(?:online class|lecture|presentation|classroom)\b/i.test(sentence) && /(?:\b(?:share|show|broadcast)\s+(?:your|the|my)\s+screen\b|\b(?:allow|grant|give)\b.{0,20}\bremote access\b|(?:screen\s*share|സ്ക്രീൻ ഷെയർ).{0,18}(?:cheyy|ചെയ്യ)|(?:റീഫണ്ട്|തിരികെ|refund).{0,40}(?:ആപ്പ് ഇൻസ്റ്റാൾ|install.{0,10}app))/i.test(sentence)) {
        rawHits.push({
          type: "REMOTE_SUPPORT_REQUEST", group: "REMOTE_TAKEOVER", category: "ACCOUNT_TAKEOVER",
          severity: "high", weight: 40,
          en: "A request to share your screen or give remote access can expose private information.",
          ml: "സ്ക്രീനോ റിമോട്ട് ആക്സസോ നൽകുന്നത് സ്വകാര്യ വിവരങ്ങൾ പുറത്താക്കാം.",
        });
      }
      if (/(?:\bguaranteed\s+(?:returns|profits|income)\b|\bdouble\s+(?:your|the)\s+(?:cash|money|investment)\b|(?:ഇരട്ടി|ഉറപ്പായ)\s*ലാഭം|(?:മുൻകൂർ|ജോലി).{0,34}(?:പണം|തുക|ഫീസ്)|(?:പണം|തുക)\s*അയ(?:ക്ക|യ്ക്ക)(?!ാൻ|ാ[ൻം])|\b(?:registration|processing|recruitment)\s+fee\s+(?:adakk|ayakk|pay|required))/i.test(sentence)) {
        rawHits.push({
          type: "ADVANCE_OR_RETURN", group: "FINANCIAL", category: "FINANCIAL_SCAM",
          severity: "high", weight: 28,
          en: "An upfront fee, a money request or a promise of unusually high returns needs independent verification.",
          ml: "മുൻകൂർ തുകയോ അമിത ലാഭ വാഗ്ദാനമോ പണം ആവശ്യപ്പെടുന്നതോ പ്രത്യേകം പരിശോധിക്കുക.",
        });
      }
    }

    // Credential rules
    if (!ctx.isProtectiveAdvice && !ctx.isInformationalOtp) {
      if (
        /\b(share|send|give|verify|confirm|enter|update|tell)\b.{0,30}\b(otp|pin|cvv|password|passcode|mpin)\b/i.test(sentence) ||
        /\b(otp|pin|cvv|mpin)\b.{0,35}\b(share|send|required|immediately|ippo|ayakku|ayakkuka|tharu)\b/i.test(sentence) ||
        /(ഒടിപി|പിൻ|പാസ്‌വേഡ്|otp)\s*[:\-]?\s*\d{0,8}\s*(അയക്കൂ|നൽകൂ|പറയൂ|ഷെയർ ചെയ്യൂ)/i.test(sentence)
      ) {
        rawHits.push({
          type: "CREDENTIAL_HARVESTING",
          group: "CREDENTIALS",
          category: "ACCOUNT_TAKEOVER",
          severity: "critical",
          weight: 45,
          en: "The message asks you to send or share an OTP, PIN, password, or card code. Legitimate banks never ask for these.",
          ml: "സന്ദേശത്തിൽ OTP, PIN, പാസ്‌വേഡ് അല്ലെങ്കിൽ CVV അയക്കാൻ ആവശ്യപ്പെടുന്നു. യഥാർത്ഥ ബാങ്കുകൾ ഇവ ചോദിക്കില്ല.",
        });
      }
    }

    if (!/\b(?:never|don't|do not|avoid)\s+(?:install|download|use|open)\b/i.test(sentence) &&
        /\b(install|download|open|use|share\s+code)\b.{0,35}\b(anydesk|teamviewer|quicksupport|rustdesk|screen\s*share)\b/i.test(sentence)) {
      rawHits.push({
        type: "REMOTE_ACCESS_APP",
        group: "REMOTE_TAKEOVER",
        category: "ACCOUNT_TAKEOVER",
        severity: "critical",
        weight: 45,
        en: "The message instructs you to install remote screen-sharing software (e.g. AnyDesk or TeamViewer).",
        ml: "AnyDesk അല്ലെങ്കിൽ TeamViewer പോലുള്ള റിമോട്ട് ആപ്പുകൾ ഇൻസ്റ്റാൾ ചെയ്യാൻ ആവശ്യപ്പെടുന്നു.",
      });
    }

    // Recruitment rules
    if (!/\b(?:fee reimbursement|fee waiver|deposit refunded)\b/i.test(sentence) && (
      /\b(registration\s*fee|training\s*fee|security\s*deposit|processing\s*fee|laptop\s*deposit|visa\s*fee|advance\s*registration\s*fee)\b/i.test(sentence) ||
      /(രജിസ്ട്രേഷൻ ഫീസ്|ട്രെയിനിംഗ് ഫീസ്|സെക്യൂരിറ്റി ഡെപ്പോസിറ്റ്)/i.test(sentence)
    )) {
      rawHits.push({
        type: ctx.isUserReport ? "RECRUITMENT_FEE_REPORTED" : "RECRUITMENT_FEE_REQUEST",
        group: "RECRUITMENT_FEE",
        category: "RECRUITMENT_FRAUD",
        severity: "high",
        weight: 35,
        en: ctx.isUserReport
          ? "You described a job offer requesting an advance or registration fee. Legitimate employers do not charge hiring fees."
          : "The message asks for a registration, training, or visa fee before hiring — a classic recruitment scam indicator.",
        ml: ctx.isUserReport
          ? "ജോലി വാഗ്ദാനത്തിനായി മുൻകൂർ രജിസ്ട്രേഷൻ ഫീസ് ആവശ്യപ്പെട്ടതായി നിങ്ങൾ സൂചിപ്പിച്ചു. യഥാർത്ഥ സ്ഥാപനങ്ങൾ ഫീസ് ഈടാക്കില്ല."
          : "ജോലി നൽകുന്നതിന് മുമ്പ് രജിസ്ട്രേഷൻ അല്ലെങ്കിൽ വിസ ഫീസ് ആവശ്യപ്പെടുന്നത് തൊഴിൽ തട്ടിപ്പിന്റെ ലക്ഷണമാണ്.",
      });
    }

    if (/\b(part[\s-]*time\s*job|work\s*from\s*home|telegram\s*task|like\s*videos)\b.{0,50}\b(earn|daily|per\s*day|rs\.?|inr|aed|£|\$)\b/i.test(sentence)) {
      rawHits.push({
        type: "TASK_OR_DAILY_INCOME_BAIT",
        group: "RECRUITMENT_BAIT",
        category: "RECRUITMENT_FRAUD",
        severity: "high",
        weight: 30,
        en: "The message promotes unrealistic daily income for simple online tasks.",
        ml: "ലളിതമായ ഓൺലൈൻ ജോലികൾക്ക് അമിതമായ ദിവസവരുമാനം വാഗ്ദാനം ചെയ്യുന്നു.",
      });
    }

    // Govt coercion
    if (
      /\b(digital\s*arrest|cbi|ncb|ed\s*notice|customs\s*seized|trai|cyber\s*cell|arrest\s*warrant|money\s*laundering|aadhaar\s*blocked)\b/i.test(sentence) ||
      /(ഡിജിറ്റൽ അറസ്റ്റ്|അറസ്റ്റ് വാറണ്ട്|കസ്റ്റംസ്)/i.test(sentence)
    ) {
      rawHits.push({
        type: "GOVERNMENT_COERCION",
        group: "COERCION",
        category: "GOVERNMENT_IMPERSONATION",
        severity: "critical",
        weight: 45,
        en: "The message uses government, police, or legal threats (such as 'digital arrest'). Authorities never demand money over chat.",
        ml: "പോലീസ്, കസ്റ്റംസ്, 'ഡിജിറ്റൽ അറസ്റ്റ്' തുടങ്ങിയ ഭീഷണികൾ ഇതിൽ ഉണ്ട്. അധികാരികൾ ചാറ്റിലൂടെ പണം ആവശ്യപ്പെടില്ല.",
      });
    }

    // Account / KYC threat
    if (/\b(kyc\s*(update|expired|pending|suspended)|account\s*(will\s*be\s*)?(blocked|suspended|frozen|deactivated)|block\s*aavum|ബ്ലോക്ക് ആകും)\b/i.test(sentence)) {
      rawHits.push({
        type: "ACCOUNT_OR_KYC_THREAT",
        group: "ACCOUNT_THREAT",
        category: "BANKING_IMPERSONATION",
        severity: "high",
        weight: 25,
        en: "The message threatens that your bank account or KYC will be blocked.",
        ml: "നിങ്ങളുടെ ബാങ്ക് അക്കൗണ്ട് അല്ലെങ്കിൽ KYC ബ്ലോക്ക് ആകുമെന്ന് ഭീഷണിപ്പെടുത്തുന്നു.",
      });
    }

    // Delivery
    if (/\b(parcel|package|delivery|courier|india\s*post|royal\s*mail|evri|dhl|aramex|emirates\s*post)\b.{0,50}\b(address|customs|redelivery|fee|held|link)\b/i.test(sentence)) {
      rawHits.push({
        type: "DELIVERY_IMPERSONATION",
        group: "DELIVERY",
        category: "DELIVERY_IMPERSONATION",
        severity: "high",
        weight: 28,
        en: "The message claims a parcel delivery is held up and asks for a fee or address update via a link.",
        ml: "പാഴ്സൽ തടഞ്ഞുവെച്ചിരിക്കുകയാണെന്നും ലിങ്ക് വഴി ഫീസോ വിലാസമോ നൽകണമെന്നും ആവശ്യപ്പെടുന്നു.",
      });
    }

    // Urgency
    if (
      !ctx.isInformationalOtp &&
      (/\b(act\s*now|immediately|within\s*\d+\s*(hours?|mins?|minutes?)|urgent|last\s*warning|final\s*notice|today\s*only)\b/i.test(sentence) ||
        /(ഉടൻ|അവസാന മുന്നറിയിപ്പ്|ഇപ്പോൾ തന്നെ)/i.test(sentence))
    ) {
      rawHits.push({
        type: "URGENCY_PRESSURE",
        group: "URGENCY",
        category: "URGENCY",
        severity: "medium",
        weight: 15,
        en: "The message creates artificial urgency to pressure you into acting before verifying.",
        ml: "പരിശോധിക്കാൻ സമയം നൽകാതെ ഉടൻ നടപടിയെടുക്കാൻ സമ്മർദ്ദം ചെലുത്തുന്നു.",
      });
    }

    // Financial bait
    if (
      !/\bbank transfer (?:receipt|confirmation|completed|received|kittiyathinte receipt)\b/i.test(sentence) &&
      /\b(pay\s*now|send\s*money|bank\s*transfer|gift\s*card|upi\s*collect|won|winner|lottery|cashback|tax\s*refund|guaranteed\s*(profit|return)|risk[\s-]*free\s*investment)\b/i.test(
        sentence
      )
    ) {
      rawHits.push({
        type: "FINANCIAL_BAIT_OR_PAYMENT",
        group: "FINANCIAL",
        category: "FINANCIAL_SCAM",
        severity: "high",
        weight: 25,
        en: "The message contains payment demands, unexpected prize/refund claims, or guaranteed investment promises.",
        ml: "പണം ആവശ്യപ്പെടുകയോ സമ്മാനം/റീഫണ്ട് അല്ലെങ്കിൽ ഉറപ്പായ ലാഭം വാഗ്ദാനം ചെയ്യുകയോ ചെയ്യുന്നു.",
      });
    }
  }

  // Look for combinations of independent cues across short messages.
  const contextWindow = normalized.slice(0, 750);
  if (!/\b(?:never|do not|avoid)\s+(?:send|give|pay|share|read|buy|transfer)\b/i.test(contextWindow)) {
    if (/(?:\b(?:room|rental|flat|house|viewing|വീട്)|വീട്|(?:holding|rent)\s+deposit)/i.test(contextWindow) &&
        /(?:deposit|advance|ടോക്കൺ തുക|മുൻകൂർ)/i.test(contextWindow) &&
        /(?:before|without|ippo|kaanikkilla|മുമ്പ്|കാണിക്കില്ല)/i.test(contextWindow)) {
      rawHits.push({type:"RENTAL_ADVANCE", group:"RENTAL_ADVANCE", category:"FINANCIAL_SCAM",
        severity:"high", weight:35, en:"Advance rent or a deposit is being requested before a viewing.", ml:"വീട് കാണിക്കും മുമ്പ് അഡ്വാൻസ് ആവശ്യപ്പെടുന്നു."});
    }
    if (/(?:new number|phone.{0,15}(?:lost|broken|poyi)|lost.{0,12}phone|ഫോൺ.{0,12}(?:പോയി|നഷ്ട)|പുതിയ നമ്പർ)/i.test(contextWindow) &&
        /(?:money|account|transfer|ayakka|പണം|രൂപ|അയക്ക|pay\b)/i.test(contextWindow) &&
        /(?:dad|mum|mom|amme|acha|അമ്മ|അച്ഛ|don.t call|vilikkalle|വിളിക്കേണ്ട)/i.test(contextWindow)) {
      rawHits.push({type:"FAMILY_REQUEST", group:"FAMILY_REQUEST", category:"FINANCIAL_SCAM",
        severity:"high", weight:35, en:"A changed phone story accompanies a request for money. Call the person's usual number.", ml:"ഫോൺ മാറിയെന്ന് പറഞ്ഞ് പണം ആവശ്യപ്പെടുന്നു. പരിചിതമായ നമ്പറിൽ വിളിക്കുക."});
    }
    if (/(?:withdraw|wallet|courier|parcel|trading|shipment|പാഴ്സൽ)/i.test(contextWindow) &&
        /(?:release|unlock|frozen|hold|വിട്ടുകിട്ടാൻ)/i.test(contextWindow) &&
        /(?:fee|tax|payment|പണം|തുക)/i.test(contextWindow)) {
      rawHits.push({type:"FUND_RELEASE", group:"FUND_RELEASE", category:"FINANCIAL_SCAM",
        severity:"high", weight:35, en:"A demand for payment to unlock money or a delivery needs independent verification.", ml:"പണമോ സാധനമോ വിട്ടുകിട്ടാൻ ആവശ്യപ്പെടുന്ന തുക പ്രത്യേകം പരിശോധിക്കുക."});
    }
    if (/\bgift\s*cards?\b/i.test(contextWindow) &&
        /\b(?:send|share|read|text|forward)\b/i.test(contextWindow) &&
        /\b(?:numbers?|codes?|pins?|photos?)\b/i.test(contextWindow)) {
      rawHits.push({type:"GIFT_CODE", group:"GIFT_CODE", category:"FINANCIAL_SCAM",
        severity:"high", weight:35, en:"Someone is asking for gift cards and their codes. Check with them separately.", ml:"ഗിഫ്റ്റ് കാർഡ് കോഡുകൾ ആവശ്യപ്പെടുന്നു. നേരിട്ട് ഉറപ്പാക്കുക."});
    }
    if (/\b(?:tell|share|forward|read|send)\b.{0,26}\bcode\b/i.test(contextWindow) &&
        /\b(?:phone|texted|received|sms|verification)\b/i.test(contextWindow) &&
        /\b(?:withdrawal|security|payment|bank|transaction|fraud)\b/i.test(contextWindow)) {
      rawHits.push({type:"PHONE_CODE", group:"PHONE_CODE", category:"FINANCIAL_SCAM",
        severity:"high", weight:35, en:"A caller wants a code from your phone. Do not disclose it.", ml:"ഫോണിൽ ലഭിച്ച കോഡ് ആവശ്യപ്പെടുന്നു. നൽകരുത്."});
    }
  }
  // Embedded URLs
  const urls = normalized.match(URL_IN_TEXT_RE) || [];
  for (const rawU of urls.slice(0, 3)) {
    const { findings } = analyzeUrlStructureLocal(rawU);
    for (const uf of findings) {
      rawHits.push({
        ...uf,
        group: `URL_${uf.type}`,
        category: "PHISHING_URL",
        weight: uf.severity === "critical" || uf.severity === "high" ? 30 : 15,
      });
    }
  }

  // Deduplicate by evidence group
  const sevRank: Record<string, number> = { low: 1, medium: 2, high: 3, critical: 4 };
  const dedupMap = new Map<string, RuleHit>();
  for (const hit of rawHits) {
    const prev = dedupMap.get(hit.group);
    if (!prev || sevRank[hit.severity] > sevRank[prev.severity]) {
      dedupMap.set(hit.group, hit);
    }
  }
  const deduped = Array.from(dedupMap.values());

  let score = 0;
  let hasCritical = false;
  const categories: string[] = [];
  const indicators: Indicator[] = deduped.map((d) => {
    score += d.weight;
    if (d.severity === "critical") hasCritical = true;
    if (!categories.includes(d.category)) categories.push(d.category);
    return {
      type: d.type,
      severity: d.severity,
      description: language === "ml" ? d.ml : d.en,
    };
  });

  const riskLevel = scoreToRisk(score, hasCritical, normalized.length);
  const confidence = assessConfidence(indicators, counterCodes.length, normalized.length);
  const { rec, avoid } = buildActions(riskLevel, language);
  const primaryCategory =
    categories[0] ||
    (counterCodes.includes("PROTECTIVE_ADVICE") ? "SECURITY_AWARENESS" : "NO_SPECIFIC_SCAM_PATTERN");

  return {
    assessment_id: `local-${crypto.randomUUID()}`,
    access_token: "local-only",
    input_type: "message",
    language,
    detected_language: detectedLang,
    region,
    risk_level: riskLevel,
    confidence,
    category: primaryCategory,
    secondary_categories: categories.slice(1),
    summary: buildSummary(riskLevel, language),
    indicators,
    conflicting_evidence: counterCodes.map((c) =>
      c === "PROTECTIVE_ADVICE"
        ? language === "ml"
          ? "OTP പങ്കുവെക്കരുതെന്ന സുരക്ഷാ മുന്നറിയിപ്പ് സന്ദേശത്തിൽ ഉണ്ട്."
          : "The message includes security-awareness advice warning against sharing OTPs."
        : language === "ml"
        ? "ഇതൊരു സാധാരണ OTP അറിയിപ്പ് പോലെയാണ് കാണപ്പെടുന്നത്."
        : "The text resembles an informational authentication notice."
    ),
    missing_information:
      language === "ml"
        ? ["അയച്ചയാളുടെ ഔദ്യോഗിക വിവരങ്ങൾ", "തത്സമയ URL റെപ്യൂട്ടേഷൻ പരിശോധന"]
        : ["Verified sender identity", "Live external URL reputation lookup"],
    recommended_actions: rec,
    actions_to_avoid: avoid,
    official_resources: OFFICIAL_RESOURCES[region],
    limitations: buildLimitations(language),
    redacted_preview: redacted.slice(0, 400),
    pii_detected: piiDetected,
    analyzed_at: new Date().toISOString(),
    engine_version: "2.0.0-local",
    rule_version: "2.0.0",
    source_availability: {
      deterministic_rules: true,
      url_reputation_providers: "LOCAL_ONLY_NO_EXTERNAL_CALL",
      ai_explanation_provider: "LOCAL_DETERMINISTIC_RULES",
    },
    _localRuleHits: deduped,
  };
}

export function evaluateUrlLocal(
  rawUrl: string,
  language: LanguageCode,
  region: RegionCode
): AssessmentResponse & { _localRuleHits?: RuleHit[] } {
  const { details, findings } = analyzeUrlStructureLocal(rawUrl);
  let score = 0;
  let hasCritical = false;
  const hits: RuleHit[] = findings.map((f) => {
    const w = f.severity === "critical" ? 45 : f.severity === "high" ? 30 : 15;
    score += w;
    if (f.severity === "critical") hasCritical = true;
    return { ...f, group: f.type, category: "URL_SAFETY_CHECK", weight: w };
  });

  const indicators: Indicator[] = hits.map((h) => ({
    type: h.type,
    severity: h.severity,
    description: language === "ml" ? h.ml : h.en,
  }));

  const riskLevel = scoreToRisk(score, hasCritical, rawUrl.trim().length);
  const { rec, avoid } = buildActions(riskLevel, language);

  return {
    assessment_id: `local-${crypto.randomUUID()}`,
    access_token: "local-only",
    input_type: "url",
    language,
    detected_language: "en",
    region,
    risk_level: riskLevel,
    confidence: assessConfidence(indicators, 0, rawUrl.trim().length),
    category: details.lookalike_brand ? "BRAND_IMPERSONATION" : "URL_SAFETY_CHECK",
    secondary_categories: [],
    summary: buildSummary(riskLevel, language),
    indicators,
    conflicting_evidence: [],
    missing_information:
      language === "ml"
        ? ["തത്സമയ ഡൊമെയ്ൻ റെപ്യൂട്ടേഷൻ വിവരങ്ങൾ"]
        : ["Live external domain reputation & WHOIS/RDAP age"],
    recommended_actions: rec,
    actions_to_avoid: avoid,
    official_resources: OFFICIAL_RESOURCES[region],
    limitations: buildLimitations(language),
    pii_detected: [],
    url_details: details,
    analyzed_at: new Date().toISOString(),
    engine_version: "2.0.0-local",
    rule_version: "2.0.0",
    source_availability: {
      deterministic_rules: true,
      url_reputation_providers: "LOCAL_ONLY_NO_EXTERNAL_CALL",
      ai_explanation_provider: "LOCAL_DETERMINISTIC_RULES",
    },
    _localRuleHits: hits,
  };
}

export function evaluateQrLocal(
  payload: string,
  language: LanguageCode,
  region: RegionCode
): AssessmentResponse & { _localRuleHits?: RuleHit[] } {
  const { details, findings } = analyzeQrPayloadLocal(payload, language);
  let score = 0;
  let hasCritical = false;
  const hits: RuleHit[] = findings.map((f) => {
    const w = f.severity === "critical" ? 45 : f.severity === "high" ? 30 : 15;
    score += w;
    if (f.severity === "critical") hasCritical = true;
    return { ...f, group: f.type, category: `QR_${details.payload_type}`, weight: w };
  });

  const indicators: Indicator[] = hits.map((h) => ({
    type: h.type,
    severity: h.severity,
    description: language === "ml" ? h.ml : h.en,
  }));

  const riskLevel = scoreToRisk(score, hasCritical, payload.trim().length);
  const { rec, avoid } = buildActions(riskLevel, language);

  return {
    assessment_id: `local-${crypto.randomUUID()}`,
    access_token: "local-only",
    input_type: "qr",
    language,
    detected_language: "en",
    region,
    risk_level: riskLevel,
    confidence: assessConfidence(indicators, 0, payload.trim().length),
    category: `QR_${details.payload_type}`,
    secondary_categories: [],
    summary: buildSummary(riskLevel, language),
    indicators,
    conflicting_evidence: [],
    missing_information:
      language === "ml"
        ? ["QR കോഡ് നൽകിയ വ്യക്തിയുടെയോ സ്ഥാപനത്തിന്റെയോ സ്ഥിരീകരണം"]
        : ["Physical merchant or sender verification"],
    recommended_actions: rec,
    actions_to_avoid: avoid,
    official_resources: OFFICIAL_RESOURCES[region],
    limitations: buildLimitations(language),
    pii_detected: [],
    qr_details: details,
    analyzed_at: new Date().toISOString(),
    engine_version: "2.0.0-local",
    rule_version: "2.0.0",
    source_availability: {
      deterministic_rules: true,
      url_reputation_providers: "LOCAL_ONLY_NO_EXTERNAL_CALL",
      ai_explanation_provider: "LOCAL_DETERMINISTIC_RULES",
    },
    _localRuleHits: hits,
  };
}

export function switchLocalAssessmentLanguage(
  assessment: AssessmentResponse & { _localRuleHits?: RuleHit[] },
  targetLanguage: LanguageCode
): AssessmentResponse & { _localRuleHits?: RuleHit[] } {
  const { rec, avoid } = buildActions(assessment.risk_level, targetLanguage);
  const hits = assessment._localRuleHits || [];
  const indicators: Indicator[] =
    hits.length > 0
      ? hits.map((h) => ({
          type: h.type,
          severity: h.severity,
          description: targetLanguage === "ml" ? h.ml : h.en,
        }))
      : assessment.indicators;

  return {
    ...assessment,
    language: targetLanguage,
    summary: buildSummary(assessment.risk_level, targetLanguage),
    indicators,
    recommended_actions: rec,
    actions_to_avoid: avoid,
    limitations: buildLimitations(targetLanguage),
  };
}
