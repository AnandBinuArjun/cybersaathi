import base64
import httpx
from app.core.config import get_settings
from app.intelligence.base import ProviderResult, ProviderState
from app.intelligence.cache import IntelligenceCache
from app.intelligence.privacy_filter import is_url_safe_for_external_lookup

_intel_cache = IntelligenceCache(ttl_seconds=300)


def check_google_web_risk(url: str) -> ProviderResult:
    settings = get_settings()
    if not settings.google_web_risk_api_key:
        return ProviderResult("google_web_risk", ProviderState.NOT_CONFIGURED, "API key not configured.")
    try:
        resp = httpx.get(
            "https://webrisk.googleapis.com/v1/uris:search",
            params={
                "key": settings.google_web_risk_api_key,
                "uri": url,
                "threatTypes": ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE"],
            },
            timeout=3.5,
        )
        if resp.status_code == 429:
            return ProviderResult("google_web_risk", ProviderState.RATE_LIMITED, "Quota exceeded.")
        if resp.status_code >= 400:
            return ProviderResult("google_web_risk", ProviderState.ERROR, f"HTTP {resp.status_code}")
        data = resp.json()
        if data.get("threat"):
            return ProviderResult("google_web_risk", ProviderState.MATCH, "Threat match found.", threat_type="SOCIAL_ENGINEERING")
        return ProviderResult("google_web_risk", ProviderState.NO_MATCH, "No match in Google Web Risk.")
    except httpx.TimeoutException:
        return ProviderResult("google_web_risk", ProviderState.TIMEOUT, "Request timed out.")
    except Exception as exc:
        return ProviderResult("google_web_risk", ProviderState.ERROR, str(type(exc).__name__))


def check_virustotal(url: str) -> ProviderResult:
    settings = get_settings()
    if not settings.virustotal_api_key:
        return ProviderResult("virustotal", ProviderState.NOT_CONFIGURED, "API key not configured.")
    try:
        url_id = base64.urlsafe_b64encode(url.encode("utf-8")).decode("ascii").rstrip("=")
        resp = httpx.get(
            f"https://www.virustotal.com/api/v3/urls/{url_id}",
            headers={"x-apikey": settings.virustotal_api_key},
            timeout=3.5,
        )
        if resp.status_code == 404:
            return ProviderResult("virustotal", ProviderState.NO_MATCH, "No existing report in VirusTotal.")
        if resp.status_code == 429:
            return ProviderResult("virustotal", ProviderState.RATE_LIMITED, "VirusTotal quota exceeded.")
        if resp.status_code >= 400:
            return ProviderResult("virustotal", ProviderState.ERROR, f"HTTP {resp.status_code}")
        stats = resp.json().get("data", {}).get("attributes", {}).get("last_analysis_stats", {})
        malicious = int(stats.get("malicious", 0))
        suspicious = int(stats.get("suspicious", 0))
        if malicious > 0 or suspicious > 0:
            return ProviderResult(
                "virustotal",
                ProviderState.MATCH,
                f"Flagged by {malicious} malicious / {suspicious} suspicious engines.",
                threat_type="MALICIOUS_URL",
            )
        return ProviderResult("virustotal", ProviderState.NO_MATCH, "No malicious detections in VirusTotal.")
    except httpx.TimeoutException:
        return ProviderResult("virustotal", ProviderState.TIMEOUT, "Request timed out.")
    except Exception as exc:
        return ProviderResult("virustotal", ProviderState.ERROR, str(type(exc).__name__))


def check_urlhaus(url: str) -> ProviderResult:
    settings = get_settings()
    if not settings.urlhaus_enabled:
        return ProviderResult("urlhaus", ProviderState.NOT_CONFIGURED, "URLhaus adapter disabled.")
    try:
        resp = httpx.post("https://urlhaus-api.abuse.ch/v1/url/", data={"url": url}, timeout=3.5)
        if resp.status_code >= 400:
            return ProviderResult("urlhaus", ProviderState.ERROR, f"HTTP {resp.status_code}")
        data = resp.json()
        if data.get("query_status") == "ok":
            return ProviderResult("urlhaus", ProviderState.MATCH, "Listed in URLhaus malware database.", threat_type=data.get("threat"))
        return ProviderResult("urlhaus", ProviderState.NO_MATCH, "Not listed in URLhaus.")
    except httpx.TimeoutException:
        return ProviderResult("urlhaus", ProviderState.TIMEOUT, "Request timed out.")
    except Exception as exc:
        return ProviderResult("urlhaus", ProviderState.ERROR, str(type(exc).__name__))


def run_threat_intelligence(raw_url: str) -> list[ProviderResult]:
    """Run privacy-filtered threat-intelligence checks across configured adapters."""
    safe, reason = is_url_safe_for_external_lookup(raw_url)
    if not safe:
        return [
            ProviderResult(
                provider="privacy_filter",
                state=ProviderState.SKIPPED_FOR_PRIVACY,
                detail=f"External lookup skipped to protect privacy ({reason}).",
            )
        ]

    cached = _intel_cache.get(raw_url)
    if cached is not None:
        return cached

    results = [
        check_google_web_risk(raw_url),
        check_virustotal(raw_url),
        check_urlhaus(raw_url),
    ]
    _intel_cache.set(raw_url, results)
    return results
