import ipaddress
import re
from urllib.parse import urlparse

from app.core.security import strip_sensitive_url_params, validate_url_ssrf
from app.schemas.analysis import UrlDetails

URL_SHORTENERS = {
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly",
    "rb.gy", "cutt.ly", "shorturl.at", "tiny.cc", "rebrand.ly", "s.id"
}

SUSPICIOUS_TLDS = {
    ".xyz", ".top", ".buzz", ".click", ".gq", ".tk", ".ml", ".cf", ".ga",
    ".work", ".support", ".info", ".icu", ".vip", ".loan", ".win"
}

PROTECTED_BRANDS = {
    "sbi": ["sbi.co.in", "onlinesbi.sbi"],
    "hdfc": ["hdfcbank.com"],
    "icici": ["icicibank.com"],
    "axis": ["axisbank.com"],
    "paytm": ["paytm.com"],
    "phonepe": ["phonepe.com"],
    "googlepay": ["pay.google.com"],
    "indiapost": ["indiapost.gov.in"],
    "hmrc": ["gov.uk"],
    "royalmail": ["royalmail.com"],
    "emiratespost": ["emiratespost.ae"],
    "dubaipolice": ["dubaipolice.gov.ae"],
    "paypal": ["paypal.com"],
    "amazon": ["amazon.in", "amazon.co.uk", "amazon.ae", "amazon.com"],
    "netflix": ["netflix.com"],
    "dhl": ["dhl.com"],
    "fedex": ["fedex.com"],
}


def _normalize_url(raw_url: str) -> str:
    trimmed = raw_url.strip()
    if not re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*://", trimmed):
        trimmed = f"https://{trimmed}"
    return trimmed


def analyze_url_structure(raw_url: str) -> tuple[UrlDetails, list[dict]]:
    """Inspect a URL without fetching remote content.

    Returns (UrlDetails, list_of_finding_dicts).
    """
    normalized = _normalize_url(raw_url)
    ssrf_safe, ssrf_reason = validate_url_ssrf(normalized)
    safe_display_url = strip_sensitive_url_params(normalized)

    parsed = urlparse(normalized)
    scheme = parsed.scheme.lower()
    hostname = (parsed.hostname or "").lower()

    is_punycode = "xn--" in hostname
    is_ip_literal = False
    try:
        ipaddress.ip_address(hostname)
        is_ip_literal = True
    except ValueError:
        pass

    is_shortener = hostname in URL_SHORTENERS or any(hostname.endswith("." + s) for s in URL_SHORTENERS)

    lookalike_brand: str | None = None
    findings: list[dict] = []

    if not ssrf_safe:
        findings.append({
            "type": "RESTRICTED_OR_UNSAFE_URL",
            "severity": "high",
            "en": f"This address targets a restricted or unsupported network destination ({ssrf_reason}).",
            "ml": f"ഈ ലിങ്ക് സുരക്ഷിതമല്ലാത്തതോ നിയന്ത്രിതമായതോ ആയ ഒരു നെറ്റ്‌വർക്ക് വിലാസത്തിലേക്കാണ് പോകുന്നത് ({ssrf_reason}).",
        })

    if scheme == "http":
        findings.append({
            "type": "INSECURE_HTTP",
            "severity": "medium",
            "en": "The link uses unencrypted HTTP instead of HTTPS.",
            "ml": "ഈ ലിങ്ക് സുരക്ഷിതമായ HTTPS-ന് പകരം എൻക്രിപ്റ്റ് ചെയ്യാത്ത HTTP ആണ് ഉപയോഗിക്കുന്നത്.",
        })

    if is_punycode:
        findings.append({
            "type": "PUNYCODE_HOMOGRAPH",
            "severity": "high",
            "en": "The domain uses Punycode (xn--), which can be used to imitate familiar brand names.",
            "ml": "പരിചിതമായ ബ്രാൻഡുകളുടെ പേര് അനുകരിക്കാൻ ഉപയോഗിക്കുന്ന Punycode (xn--) ഈ ഡൊമെയ്നിൽ ഉണ്ട്.",
        })

    if is_ip_literal:
        findings.append({
            "type": "IP_ADDRESS_URL",
            "severity": "high",
            "en": "The link uses a raw IP address instead of an official domain name.",
            "ml": "ഔദ്യോഗിക വെബ്സൈറ്റ് പേരിന് പകരം നേരിട്ടുള്ള IP വിലാസമാണ് ഈ ലിങ്കിൽ ഉള്ളത്.",
        })

    if is_shortener:
        findings.append({
            "type": "URL_SHORTENER",
            "severity": "medium",
            "en": "A URL shortener hides the true destination website.",
            "ml": "യഥാർത്ഥ വെബ്സൈറ്റ് വിലാസം മറച്ചുവെക്കുന്ന ഒരു ഷോർട്ട് ലിങ്ക് (URL shortener) ആണിത്.",
        })

    if any(hostname.endswith(tld) for tld in SUSPICIOUS_TLDS):
        findings.append({
            "type": "UNCOMMON_OR_HIGH_RISK_TLD",
            "severity": "medium",
            "en": "The domain uses a top-level domain frequently abused in phishing campaigns.",
            "ml": "തട്ടിപ്പ് സന്ദേശങ്ങളിൽ സാധാരണയായി കാണാറുള്ള ഒരു ഡൊമെയ്ൻ എക്സ്റ്റൻഷൻ ആണ് ഇതിനുള്ളത്.",
        })

    if "@" in (parsed.netloc or ""):
        findings.append({
            "type": "AT_SYMBOL_OBFUSCATION",
            "severity": "high",
            "en": "The URL contains '@' in the host section, a classic trick to disguise the real destination.",
            "ml": "യഥാർത്ഥ വെബ്സൈറ്റ് മറയ്ക്കാൻ ഉപയോഗിക്കുന്ന '@' ചിഹ്നം ഈ ലിങ്കിൽ ഉണ്ട്.",
        })

    if hostname.count(".") >= 4:
        findings.append({
            "type": "EXCESSIVE_SUBDOMAINS",
            "severity": "medium",
            "en": "The web address has an unusually high number of subdomains.",
            "ml": "ഈ വെബ്സൈറ്റ് വിലാസത്തിൽ അസാധാരണമാംവിധം കൂടുതൽ സബ്‌ഡൊമെയ്‌നുകൾ ഉണ്ട്.",
        })

    # Brand lookalike check (brand keyword in hostname, but not an official domain)
    compact_host = hostname.replace("-", "")
    for brand, official_domains in PROTECTED_BRANDS.items():
        if brand in compact_host:
            is_official = any(hostname == d or hostname.endswith("." + d) for d in official_domains)
            if not is_official:
                lookalike_brand = brand.upper()
                findings.append({
                    "type": "BRAND_IMPERSONATION_DOMAIN",
                    "severity": "critical",
                    "en": f"The domain references '{brand.upper()}' but is not an official {brand.upper()} domain.",
                    "ml": f"ഈ ഡൊമെയ്‌നിൽ '{brand.upper()}' എന്ന പേരുണ്ടെങ്കിലും ഇത് ഔദ്യോഗിക വെബ്സൈറ്റ് അല്ല.",
                })
                break

    details = UrlDetails(
        normalized_url=safe_display_url,
        scheme=scheme,
        hostname=hostname,
        is_punycode=is_punycode,
        is_ip_literal=is_ip_literal,
        is_shortener=is_shortener,
        ssrf_safe=ssrf_safe,
        ssrf_block_reason=ssrf_reason,
        lookalike_brand=lookalike_brand,
    )
    return details, findings
