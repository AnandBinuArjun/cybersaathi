import type { LanguageCode, QrDetails } from "@/lib/types";
import { analyzeUrlStructureLocal, type LocalFinding } from "./urlChecker";

export function analyzeQrPayloadLocal(
  payload: string,
  language: LanguageCode
): { details: QrDetails; findings: LocalFinding[] } {
  const trimmed = payload.trim();
  const lower = trimmed.toLowerCase();
  const findings: LocalFinding[] = [];

  if (lower.startsWith("upi://pay")) {
    let pa = "";
    let pn = "";
    let am = "";
    try {
      const parsed = new URL(trimmed);
      pa = parsed.searchParams.get("pa") || "";
      pn = parsed.searchParams.get("pn") || "";
      am = parsed.searchParams.get("am") || "";
    } catch {
      // ignore parse errors
    }

    findings.push({
      type: "UPI_PAYMENT_QR",
      severity: "medium",
      en: "This QR code initiates a UPI payment request. Scanning a QR code is only for paying money, never for receiving money.",
      ml: "ഇതൊരു UPI പെയ്മെന്റ് QR കോഡാണ്. പണം അയക്കാൻ മാത്രമേ QR കോഡ് സ്കാൻ ചെയ്യാവൂ; പണം ലഭിക്കാൻ ഒരിക്കലും സ്കാൻ ചെയ്യരുത്.",
    });
    if (am) {
      findings.push({
        type: "PREFILLED_PAYMENT_AMOUNT",
        severity: "high",
        en: `The QR code has a pre-filled payment amount (${am}). Verify the recipient before approving.`,
        ml: `ഈ QR കോഡിൽ തുക (${am}) മുൻകൂട്ടി രേഖപ്പെടുത്തിയിട്ടുണ്ട്. പണം അയക്കുന്നതിന് മുമ്പ് ഉറപ്പുവരുത്തുക.`,
      });
    }

    return {
      details: {
        payload_type: "UPI_PAYMENT",
        preview_summary:
          language === "en"
            ? `UPI Payment to ${pn || "Unknown"} (${pa || "No VPA"})`
            : `${pn || "അജ്ഞാതൻ"} (${pa || "VPA ഇല്ല"}) എന്നയാളിലേക്ക് UPI പെയ്മെന്റ്`,
        parsed_fields: { payee_vpa: pa, payee_name: pn, amount: am || null },
        action_explanation:
          language === "en"
            ? "Opening this in a payment app will prompt you to send money to the listed UPI ID."
            : "ഇത് പെയ്മെന്റ് ആപ്പിൽ തുറന്നാൽ നൽകിയിട്ടുള്ള UPI ഐഡിയിലേക്ക് പണം അയക്കാൻ ആവശ്യപ്പെടും.",
      },
      findings,
    };
  }

  if (lower.startsWith("http://") || lower.startsWith("https://")) {
    const { details, findings: urlFindings } = analyzeUrlStructureLocal(trimmed);
    return {
      details: {
        payload_type: "URL",
        preview_summary: details.normalized_url,
        parsed_fields: { hostname: details.hostname, scheme: details.scheme },
        action_explanation:
          language === "en"
            ? "Proceeding would open this website in your browser. Verify the domain before entering any information."
            : "തുടർന്നാൽ ഈ വെബ്സൈറ്റ് നിങ്ങളുടെ ബ്രൗസറിൽ തുറക്കും. വിവരങ്ങൾ നൽകുന്നതിന് മുമ്പ് വിലാസം ഉറപ്പുവരുത്തുക.",
      },
      findings: urlFindings,
    };
  }

  if (lower.startsWith("wifi:")) {
    const parts = trimmed.slice(5).split(";");
    let ssid = "Unknown";
    let sec = "Unknown";
    let hasPwd = false;
    for (const part of parts) {
      if (part.startsWith("S:")) ssid = part.slice(2) || ssid;
      if (part.startsWith("T:")) sec = part.slice(2) || sec;
      if (part.startsWith("P:") && part.slice(2)) hasPwd = true;
    }
    return {
      details: {
        payload_type: "WIFI",
        preview_summary: `Wi-Fi Network: ${ssid} (${sec})`,
        parsed_fields: { ssid, security: sec, password_present: hasPwd },
        action_explanation:
          language === "en"
            ? "Proceeding would ask your device to join this Wi-Fi network. Only join trusted networks."
            : "തുടർന്നാൽ നിങ്ങളുടെ ഉപകരണം ഈ Wi-Fi നെറ്റ്‌വർക്കിലേക്ക് കണക്ട് ചെയ്യാൻ ആവശ്യപ്പെടും.",
      },
      findings,
    };
  }

  if (lower.startsWith("begin:vcard")) {
    return {
      details: {
        payload_type: "CONTACT",
        preview_summary: language === "en" ? "Contact Card (vCard)" : "കോൺടാക്റ്റ് കാർഡ് (vCard)",
        parsed_fields: { raw_length: trimmed.length },
        action_explanation:
          language === "en"
            ? "Proceeding would offer to save a contact to your address book."
            : "തുടർന്നാൽ ഈ കോൺടാക്റ്റ് സേവ് ചെയ്യാൻ ആവശ്യപ്പെടും.",
      },
      findings,
    };
  }

  return {
    details: {
      payload_type: "TEXT",
      preview_summary: trimmed.slice(0, 200),
      parsed_fields: { length: trimmed.length },
      action_explanation:
        language === "en"
          ? "This QR code contains plain text only and does not trigger a web link or payment."
          : "ഈ QR കോഡിൽ സാധാരണ ടെക്സ്റ്റ് മാത്രമാണുള്ളത്.",
    },
    findings,
  };
}
