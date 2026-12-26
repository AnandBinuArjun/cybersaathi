const OTP_RE = /\b(otp|pin|code|cvv|mpin)\s*[:\-]?\s*(\d{4,8})\b/gi;
const AADHAAR_RE = /\b\d{4}\s?\d{4}\s?\d{4}\b/g;
const PAN_RE = /\b[A-Z]{5}\d{4}[A-Z]\b/g;
const CARD_RE = /\b(?:\d[ -]*?){13,19}\b/g;
const UPI_RE = /\b[A-Za-z0-9._-]{2,}@(okaxis|okhdfcbank|okicici|oksbi|ybl|ibl|axl|paytm|upi)\b/gi;
const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const PHONE_RE = /(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{3,5}\)?[-.\s]?)?\d{3,5}[-.\s]?\d{4}/g;
const RESET_LINK_RE = /https?:\/\/[^\s]*(?:reset[-_]?password|token=|auth=|magic[-_]?link)[^\s]*/gi;

export function redactSensitiveContentLocal(text: string): {
  redacted: string;
  detected: string[];
} {
  const detected: string[] = [];
  let out = text;

  if (RESET_LINK_RE.test(out)) {
    detected.push("AUTH_OR_RESET_LINK");
    out = out.replace(RESET_LINK_RE, "[REDACTED_AUTH_LINK]");
  }
  if (OTP_RE.test(out)) {
    detected.push("OTP_OR_PIN");
    out = out.replace(OTP_RE, (_, label) => `${label} [OTP]`);
  }
  if (AADHAAR_RE.test(out)) {
    detected.push("AADHAAR_NUMBER");
    out = out.replace(AADHAAR_RE, "[AADHAAR]");
  }
  if (PAN_RE.test(out)) {
    detected.push("PAN_IDENTIFIER");
    out = out.replace(PAN_RE, "[PAN]");
  }
  if (CARD_RE.test(out)) {
    detected.push("PAYMENT_CARD");
    out = out.replace(CARD_RE, "[CARD]");
  }
  if (UPI_RE.test(out)) {
    detected.push("UPI_ID");
    out = out.replace(UPI_RE, "[UPI_ID]");
  }
  if (EMAIL_RE.test(out)) {
    detected.push("EMAIL_ADDRESS");
    out = out.replace(EMAIL_RE, "[EMAIL]");
  }
  if (PHONE_RE.test(out)) {
    detected.push("PHONE_NUMBER");
    out = out.replace(PHONE_RE, "[PHONE]");
  }

  return { redacted: out, detected };
}
