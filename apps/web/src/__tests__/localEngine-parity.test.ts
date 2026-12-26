import { describe, expect, it } from "vitest";
import {
  evaluateMessageLocal,
  evaluateQrLocal,
  evaluateUrlLocal,
  switchLocalAssessmentLanguage,
} from "@/lib/localEngine/riskEngine";

describe("Local-first TypeScript engine parity & privacy", () => {
  it("recognizes protective OTP advice without false critical classification", () => {
    const en = evaluateMessageLocal("Never share your OTP with anyone.", "en", "IN");
    expect(en.risk_level).toBe("LOW_OBSERVED_RISK");
    expect(en.category).toBe("SECURITY_AWARENESS");

    const ml = evaluateMessageLocal("നിങ്ങളുടെ ഒടിപി ആരുമായും പങ്കുവെക്കരുത്.", "ml", "IN");
    expect(ml.risk_level).toBe("LOW_OBSERVED_RISK");

    const mg = evaluateMessageLocal("OTP aarkkum kodukkaruthu.", "en", "IN");
    expect(mg.risk_level).toBe("LOW_OBSERVED_RISK");
  });

  it("detects critical credential requests across English, Malayalam & Manglish", () => {
    const r1 = evaluateMessageLocal(
      "Please send me your OTP: 482910 immediately or your account will be blocked.",
      "en",
      "IN"
    );
    expect(r1.risk_level).toBe("CRITICAL");
    expect(r1.redacted_preview).not.toContain("482910");

    const r2 = evaluateMessageLocal(
      "നിങ്ങളുടെ ബാങ്ക് അക്കൗണ്ട് ബ്ലോക്ക് ആകും. ഉടൻ OTP: 123456 അയക്കൂ.",
      "ml",
      "IN"
    );
    expect(r2.risk_level).toBe("CRITICAL");

    const r3 = evaluateMessageLocal("Account block aavum, OTP ippo ayakku.", "en", "IN");
    expect(r3.risk_level).toBe("CRITICAL");
  });

  it("switches language locally without network calls", () => {
    const en = evaluateMessageLocal(
      "I received a job offer asking for an advance registration fee.",
      "en",
      "IN"
    );
    expect(en.category).toBe("RECRUITMENT_FRAUD");

    const ml = switchLocalAssessmentLanguage(en, "ml");
    expect(ml.language).toBe("ml");
    expect(ml.risk_level).toBe(en.risk_level);
    expect(ml.indicators[0].description).not.toBe(en.indicators[0].description);
  });

  it("evaluates URLs and QR payloads locally without retaining Wi-Fi passwords", () => {
    const u = evaluateUrlLocal("https://sbi-kyc-verify.xyz/login?token=secret123", "en", "IN");
    expect(u.url_details?.lookalike_brand).toBe("SBI");
    expect(u.url_details?.normalized_url).not.toContain("secret123");

    const q = evaluateQrLocal("WIFI:T:WPA;S:GuestNet;P:SuperSecretPassword;;", "en", "IN");
    expect(q.qr_details?.payload_type).toBe("WIFI");
    expect(JSON.stringify(q)).not.toContain("SuperSecretPassword");
  });
});
