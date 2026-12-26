import type { UrlDetails } from "@/lib/types";

const URL_SHORTENERS = new Set([
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly",
  "rb.gy", "cutt.ly", "shorturl.at", "tiny.cc", "rebrand.ly", "s.id",
]);

const SUSPICIOUS_TLDS = [
  ".xyz", ".top", ".buzz", ".click", ".gq", ".tk", ".ml", ".cf", ".ga",
  ".work", ".support", ".info", ".icu", ".vip", ".loan", ".win",
];

const PROTECTED_BRANDS: Record<string, string[]> = {
  sbi: ["sbi.co.in", "onlinesbi.sbi"],
  hdfc: ["hdfcbank.com"],
  icici: ["icicibank.com"],
  axis: ["axisbank.com"],
  paytm: ["paytm.com"],
  phonepe: ["phonepe.com"],
  googlepay: ["pay.google.com"],
  indiapost: ["indiapost.gov.in"],
  hmrc: ["gov.uk"],
  royalmail: ["royalmail.com"],
  emiratespost: ["emiratespost.ae"],
  dubaipolice: ["dubaipolice.gov.ae"],
  paypal: ["paypal.com"],
  amazon: ["amazon.in", "amazon.co.uk", "amazon.ae", "amazon.com"],
  netflix: ["netflix.com"],
  dhl: ["dhl.com"],
  fedex: ["fedex.com"],
};

const SENSITIVE_KEYS = new Set([
  "token", "auth", "code", "otp", "key", "secret", "password", "passwd", "session", "sid", "access_token",
]);

export interface LocalFinding {
  type: string;
  severity: "low" | "medium" | "high" | "critical";
  en: string;
  ml: string;
}

function isPrivateIp(host: string): boolean {
  if (host === "localhost" || host === "localhost.localdomain" || host.endsWith(".local") || host.endsWith(".internal")) {
    return true;
  }
  if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) return true;
  if (host === "::1") return true;
  return false;
}

export function analyzeUrlStructureLocal(rawUrl: string): {
  details: UrlDetails;
  findings: LocalFinding[];
} {
  let trimmed = rawUrl.trim();
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) {
    trimmed = `https://${trimmed}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      details: {
        normalized_url: rawUrl,
        scheme: "",
        hostname: "",
        is_punycode: false,
        is_ip_literal: false,
        is_shortener: false,
        ssrf_safe: false,
        ssrf_block_reason: "INVALID_URL_FORMAT",
        lookalike_brand: null,
      },
      findings: [
        {
          type: "RESTRICTED_OR_UNSAFE_URL",
          severity: "high",
          en: "This address is not a valid HTTP/HTTPS web URL.",
          ml: "ഇത് സാധുവായ ഒരു HTTP/HTTPS വെബ് വിലാസമല്ല.",
        },
      ],
    };
  }

  const scheme = parsed.protocol.replace(":", "").toLowerCase();
  const hostname = parsed.hostname.toLowerCase();
  const isPunycode = hostname.includes("xn--");
  const isIpLiteral = /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) || hostname.includes(":");
  const isShortener = URL_SHORTENERS.has(hostname);

  // Strip sensitive query parameters
  const cleanParams = new URLSearchParams();
  parsed.searchParams.forEach((v, k) => {
    cleanParams.set(k, SENSITIVE_KEYS.has(k.toLowerCase()) ? "[REDACTED]" : v);
  });
  const normalizedDisplay = `${parsed.protocol}//${parsed.host}${parsed.pathname}${
    cleanParams.toString() ? `?${cleanParams.toString()}` : ""
  }`;

  const ssrfSafe = (scheme === "http" || scheme === "https") && !isPrivateIp(hostname);
  const findings: LocalFinding[] = [];

  if (!ssrfSafe) {
    findings.push({
      type: "RESTRICTED_OR_UNSAFE_URL",
      severity: "high",
      en: "This address targets a restricted or unsupported local/private network destination.",
      ml: "ഈ ലിങ്ക് സുരക്ഷിതമല്ലാത്തതോ പ്രാദേശികമായതോ ആയ നെറ്റ്‌വർക്ക് വിലാസത്തിലേക്കാണ് പോകുന്നത്.",
    });
  }
  if (scheme === "http") {
    findings.push({
      type: "INSECURE_HTTP",
      severity: "medium",
      en: "The link uses unencrypted HTTP instead of HTTPS.",
      ml: "ഈ ലിങ്ക് എൻക്രിപ്റ്റ് ചെയ്യാത്ത HTTP ആണ് ഉപയോഗിക്കുന്നത്.",
    });
  }
  if (isPunycode) {
    findings.push({
      type: "PUNYCODE_HOMOGRAPH",
      severity: "high",
      en: "The domain uses Punycode (xn--), which can imitate familiar brand names.",
      ml: "പരിചിതമായ ബ്രാൻഡുകളെ അനുകരിക്കാൻ ഉപയോഗിക്കുന്ന Punycode (xn--) ഇതിൽ ഉണ്ട്.",
    });
  }
  if (isIpLiteral) {
    findings.push({
      type: "IP_ADDRESS_URL",
      severity: "high",
      en: "The link uses a raw IP address instead of an official domain name.",
      ml: "ഔദ്യോഗിക വെബ്സൈറ്റ് പേരിന് പകരം IP വിലാസമാണ് ഉപയോഗിച്ചിരിക്കുന്നത്.",
    });
  }
  if (isShortener) {
    findings.push({
      type: "URL_SHORTENER",
      severity: "medium",
      en: "A URL shortener hides the true destination website.",
      ml: "യഥാർത്ഥ വെബ്സൈറ്റ് മറച്ചുവെക്കുന്ന ഷോർട്ട് ലിങ്ക് ആണിത്.",
    });
  }
  if (SUSPICIOUS_TLDS.some((tld) => hostname.endsWith(tld))) {
    findings.push({
      type: "UNCOMMON_OR_HIGH_RISK_TLD",
      severity: "medium",
      en: "The domain uses a top-level domain frequently abused in phishing campaigns.",
      ml: "തട്ടിപ്പ് സന്ദേശങ്ങളിൽ സാധാരണയായി കാണാറുള്ള ഡൊമെയ്ൻ എക്സ്റ്റൻഷൻ ആണ് ഇതിനുള്ളത്.",
    });
  }

  let lookalikeBrand: string | null = null;
  const compact = hostname.replace(/-/g, "");
  for (const [brand, officialDomains] of Object.entries(PROTECTED_BRANDS)) {
    if (compact.includes(brand)) {
      const isOfficial = officialDomains.some(
        (d) => hostname === d || hostname.endsWith(`.${d}`)
      );
      if (!isOfficial) {
        lookalikeBrand = brand.toUpperCase();
        findings.push({
          type: "BRAND_IMPERSONATION_DOMAIN",
          severity: "critical",
          en: `The domain references '${lookalikeBrand}' but is not an official ${lookalikeBrand} domain.`,
          ml: `ഈ ഡൊമെയ്‌നിൽ '${lookalikeBrand}' എന്ന പേരുണ്ടെങ്കിലും ഇത് ഔദ്യോഗിക വെബ്സൈറ്റ് അല്ല.`,
        });
        break;
      }
    }
  }

  return {
    details: {
      normalized_url: normalizedDisplay,
      scheme,
      hostname,
      is_punycode: isPunycode,
      is_ip_literal: isIpLiteral,
      is_shortener: isShortener,
      ssrf_safe: ssrfSafe,
      ssrf_block_reason: ssrfSafe ? null : "PRIVATE_OR_UNSUPPORTED_HOST",
      lookalike_brand: lookalikeBrand,
    },
    findings,
  };
}
