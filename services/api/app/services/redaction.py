import re

_OTP_RE = re.compile(r"\b(otp|pin|code|cvv|mpin)\s*[:\-]?\s*(\d{4,8})\b", re.IGNORECASE)
_AADHAAR_RE = re.compile(r"\b\d{4}\s?\d{4}\s?\d{4}\b")
_PAN_RE = re.compile(r"\b[A-Z]{5}\d{4}[A-Z]\b")
_CARD_RE = re.compile(r"\b(?:\d[ -]*?){13,19}\b")
_UPI_RE = re.compile(r"\b[A-Za-z0-9._-]{2,}@(okaxis|okhdfcbank|okicici|oksbi|ybl|ibl|axl|paytm|upi)\b", re.IGNORECASE)
_EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
_PHONE_RE = re.compile(r"(?<!\d)(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{3,5}\)?[-.\s]?)?\d{3,5}[-.\s]?\d{4}(?!\d)")
_RESET_LINK_RE = re.compile(r"https?://[^\s]*(?:reset[-_]?password|token=|auth=|magic[-_]?link)[^\s]*", re.IGNORECASE)


def redact_sensitive_content(text: str) -> tuple[str, list[str]]:
    """Redact identifiable PII while preserving semantic intent for risk analysis."""
    detected: list[str] = []
    out = text

    if _RESET_LINK_RE.search(out):
        detected.append("AUTH_OR_RESET_LINK")
        out = _RESET_LINK_RE.sub("[REDACTED_AUTH_LINK]", out)

    if _OTP_RE.search(out):
        detected.append("OTP_OR_PIN")
        out = _OTP_RE.sub(lambda m: f"{m.group(1)} [OTP]", out)

    if _AADHAAR_RE.search(out):
        detected.append("AADHAAR_NUMBER")
        out = _AADHAAR_RE.sub("[AADHAAR]", out)

    if _PAN_RE.search(out):
        detected.append("PAN_IDENTIFIER")
        out = _PAN_RE.sub("[PAN]", out)

    if _CARD_RE.search(out):
        detected.append("PAYMENT_CARD")
        out = _CARD_RE.sub("[CARD]", out)

    if _UPI_RE.search(out):
        detected.append("UPI_ID")
        out = _UPI_RE.sub("[UPI_ID]", out)

    if _EMAIL_RE.search(out):
        detected.append("EMAIL_ADDRESS")
        out = _EMAIL_RE.sub("[EMAIL]", out)

    if _PHONE_RE.search(out):
        detected.append("PHONE_NUMBER")
        out = _PHONE_RE.sub("[PHONE]", out)

    return out, detected
