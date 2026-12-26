import ipaddress
import re
import time
from collections import defaultdict, deque
from threading import Lock
from urllib.parse import urlparse


# Patterns for sensitive PII redaction before any logging or external call
_OTP_PATTERN = re.compile(r"\b(?:otp|pin|code|cvv)\s*[:\-]?\s*(\d{4,8})\b", re.IGNORECASE)
_CARD_PATTERN = re.compile(r"\b(?:\d[ -]*?){13,19}\b")
_EMAIL_PATTERN = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
_PHONE_PATTERN = re.compile(r"(?<!\d)(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{3,5}\)?[-.\s]?)?\d{3,5}[-.\s]?\d{4}(?!\d)")
_AADHAAR_LIKE_PATTERN = re.compile(r"\b\d{4}\s?\d{4}\s?\d{4}\b")

_SENSITIVE_QUERY_KEYS = {
    "token", "auth", "code", "otp", "key", "secret", "password", "passwd", "session", "sid", "access_token"
}


def redact_pii(text: str) -> tuple[str, list[str]]:
    """Redact common sensitive personal information from text.

    Returns (redacted_text, list_of_detected_pii_types).
    """
    detected: list[str] = []
    redacted = text

    if _OTP_PATTERN.search(redacted):
        detected.append("OTP_OR_PIN")
        redacted = _OTP_PATTERN.sub("[REDACTED_SECRET_CODE]", redacted)

    if _AADHAAR_LIKE_PATTERN.search(redacted):
        detected.append("GOVERNMENT_ID_NUMBER")
        redacted = _AADHAAR_LIKE_PATTERN.sub("[REDACTED_ID]", redacted)

    if _CARD_PATTERN.search(redacted):
        detected.append("PAYMENT_CARD")
        redacted = _CARD_PATTERN.sub("[REDACTED_CARD]", redacted)

    if _EMAIL_PATTERN.search(redacted):
        detected.append("EMAIL_ADDRESS")
        redacted = _EMAIL_PATTERN.sub("[REDACTED_EMAIL]", redacted)

    if _PHONE_PATTERN.search(redacted):
        detected.append("PHONE_NUMBER")
        redacted = _PHONE_PATTERN.sub("[REDACTED_PHONE]", redacted)

    return redacted, detected


def strip_sensitive_url_params(raw_url: str) -> str:
    """Mask sensitive query parameters from URLs before display/external lookup."""
    parsed = urlparse(raw_url)
    if not parsed.query:
        return raw_url
    pairs = []
    for part in parsed.query.split("&"):
        if "=" in part:
            k, _ = part.split("=", 1)
            if k.lower() in _SENSITIVE_QUERY_KEYS:
                pairs.append(f"{k}=[REDACTED]")
            else:
                pairs.append(part)
        else:
            pairs.append(part)
    return parsed._replace(query="&".join(pairs)).geturl()


def validate_url_ssrf(raw_url: str) -> tuple[bool, str | None]:
    """Validate URL against SSRF targets (loopback, private, link-local, metadata, unsafe schemes)."""
    try:
        parsed = urlparse(raw_url)
    except ValueError:
        return False, "INVALID_URL_FORMAT"

    if parsed.scheme.lower() not in {"http", "https"}:
        return False, "UNSUPPORTED_SCHEME"

    hostname = (parsed.hostname or "").strip().lower()
    if not hostname:
        return False, "MISSING_HOSTNAME"

    if hostname in {"localhost", "localhost.localdomain"} or hostname.endswith((".local", ".internal", ".localhost")):
        return False, "PRIVATE_OR_LOCAL_HOST"

    # Check if hostname is an IP literal
    try:
        ip = ipaddress.ip_address(hostname)
        if (
            ip.is_private
            or ip.is_loopback
            or ip.is_link_local
            or ip.is_multicast
            or ip.is_reserved
            or ip.is_unspecified
        ):
            return False, "RESTRICTED_IP_ADDRESS"
    except ValueError:
        # Not an IP literal; domain name is acceptable for static analysis
        pass

    return True, None


class SlidingWindowRateLimiter:
    """Thread-safe in-memory sliding-window rate limiter for anonymous checks."""

    def __init__(self, max_requests: int, window_seconds: int = 60) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def allow(self, client_key: str) -> bool:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            q = self._hits[client_key]
            while q and q[0] < cutoff:
                q.popleft()
            if len(q) >= self.max_requests:
                return False
            q.append(now)
            return True
