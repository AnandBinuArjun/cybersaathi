import re
from urllib.parse import urlparse

from app.core.security import validate_url_ssrf

_PRIVATE_PATH_KEYWORDS = re.compile(
    r"(reset[-_]?password|auth[-_]?callback|oauth|magic[-_]?link|verify[-_]?email|token=|session=)",
    re.IGNORECASE,
)


def is_url_safe_for_external_lookup(raw_url: str) -> tuple[bool, str | None]:
    """Ensure private/auth/internal URLs are never sent to third-party reputation providers."""
    ssrf_ok, ssrf_reason = validate_url_ssrf(raw_url)
    if not ssrf_ok:
        return False, ssrf_reason

    parsed = urlparse(raw_url)
    if _PRIVATE_PATH_KEYWORDS.search(parsed.path or "") or _PRIVATE_PATH_KEYWORDS.search(parsed.query or ""):
        return False, "SENSITIVE_AUTH_OR_RESET_URL"

    return True, None
