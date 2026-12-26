import re
from datetime import datetime, timezone
from typing import Any

from app.core.config import get_settings
from app.core.security import redact_pii
from app.engines.qr_checker import analyze_qr_payload
from app.engines.url_checker import analyze_url_structure
from app.schemas.analysis import (
    AssessmentResponse,
    ConfidenceLevel,
    Indicator,
    LanguageCode,
    RegionCode,
    RiskLevel,
    SourceAvailability,
)
from app.services.emergency import get_official_resources

_URL_IN_TEXT_RE = re.compile(r"(https?://[^\s<>\"']+|www\.[^\s<>\"']+)", re.IGNORECASE)

# Deterministic rule definitions with bilingual explanations
MESSAGE_RULES: list[dict[str, Any]] = [
    {
        "id": "CREDENTIAL_HARVESTING",
        "category": "ACCOUNT_TAKEOVER",
        "severity": "critical",
        "weight": 40,
        "patterns": [
            r"\b(share|send|verify|confirm|enter|update)\b.{0,30}\b(otp|pin|cvv|password|passcode|mpin)\b",
            r"\b(otp|pin|cvv|mpin)\b.{0,30}\b(share|send|required|expires)\b",
            r"(ഒടിപി|പിൻ|പാസ്‌വേഡ്|otp)\s*(അയക്കൂ|നൽകൂ|പറയൂ|ഷെയർ)",
        ],
        "en": "The message asks for an OTP, PIN, password, or card security code. Legitimate banks and services never ask you to share these.",
        "ml": "സന്ദേശത്തിൽ OTP, PIN, പാസ്‌വേഡ് അല്ലെങ്കിൽ CVV ആവശ്യപ്പെടുന്നു. യഥാർത്ഥ ബാങ്കുകളോ സേവനങ്ങളോ ഇവ ഒരിക്കലും ചോദിക്കില്ല.",
    },
    {
        "id": "REMOTE_ACCESS_APP",
        "category": "ACCOUNT_TAKEOVER",
        "severity": "critical",
        "weight": 40,
        "patterns": [
            r"\b(anydesk|teamviewer|quicksupport|rustdesk|screen\s*share|remote\s*access)\b",
        ],
        "en": "The message mentions remote screen-sharing software (e.g., AnyDesk or TeamViewer), which scammers use to take control of phones and banking apps.",
        "ml": "AnyDesk അല്ലെങ്കിൽ TeamViewer പോലുള്ള റിമോട്ട് സ്ക്രീൻ-ഷെയറിംഗ് ആപ്പുകൾ ഇൻസ്റ്റാൾ ചെയ്യാൻ ആവശ്യപ്പെടുന്നു. തട്ടിപ്പുകാർ ഫോൺ നിയന്ത്രിക്കാൻ ഇത് ഉപയോഗിക്കാറുണ്ട്.",
    },
    {
        "id": "DIGITAL_ARREST_OR_GOVT_COERCION",
        "category": "GOVERNMENT_IMPERSONATION",
        "severity": "critical",
        "weight": 40,
        "patterns": [
            r"\b(digital\s*arrest|cbi|ncb|ed\s*notice|customs\s*seized|trai|cyber\s*cell|arrest\s*warrant|money\s*laundering|aadhaar\s*blocked)\b",
            r"\b(hmrc|home\s*office|visa\s*cancelled|deportation\s*notice|dubai\s*police\s*fine|cid\s*uae)\b",
            r"(ഡിജിറ്റൽ അറസ്റ്റ്|കസ്റ്റംസ്|അറസ്റ്റ് വാറണ്ട്|കേസ് രജിസ്റ്റർ)",
        ],
        "en": "The message uses government, police, or legal threats (such as 'digital arrest' or seized parcels). Law enforcement never demands money or video verification over chat.",
        "ml": "പോലീസ്, കസ്റ്റംസ്, 'ഡിജിറ്റൽ അറസ്റ്റ്' തുടങ്ങിയ സർക്കാർ ഭീഷണികൾ ഈ സന്ദേശത്തിൽ ഉണ്ട്. പോലീസ് ഒരിക്കലും ചാറ്റിലൂടെയോ വീഡിയോ കോളിലൂടെയോ പണം ആവശ്യപ്പെടില്ല.",
    },
    {
        "id": "RECRUITMENT_FEE_OR_JOB_SCAM",
        "category": "RECRUITMENT_FRAUD",
        "severity": "high",
        "weight": 30,
        "patterns": [
            r"\b(registration\s*fee|training\s*fee|security\s*deposit|processing\s*fee|laptop\s*deposit|visa\s*fee)\b",
            r"\b(part[\s-]*time\s*job|work\s*from\s*home|earn\s*(rs\.?|inr|aed|£|\$)?\s*\d{3,6}\s*(daily|per\s*day)|like\s*videos|telegram\s*task)\b",
            r"(ജോലി|രജിസ്ട്രേഷൻ ഫീസ്|വർക്ക് ഫ്രം ഹോം|ദിവസവും വരുമാനം)",
        ],
        "en": "The message shows job scam indicators such as upfront registration/visa fees or unrealistic daily-income promises.",
        "ml": "ജോലി നൽകുന്നതിന് മുമ്പ് രജിസ്ട്രേഷൻ ഫീസ് ചോദിക്കുകയോ അമിതമായ ദിവസവരുമാനം വാഗ്ദാനം ചെയ്യുകയോ ചെയ്യുന്ന തൊഴിൽ തട്ടിപ്പ് ലക്ഷണങ്ങൾ ഇതിലുണ്ട്.",
    },
    {
        "id": "BANKING_KYC_IMPERSONATION",
        "category": "BANKING_IMPERSONATION",
        "severity": "high",
        "weight": 30,
        "patterns": [
            r"\b(kyc\s*(update|expired|pending|suspended)|pan\s*card\s*update|account\s*(will\s*be\s*)?(blocked|suspended|frozen|deactivated))\b",
            r"\b(electricity\s*(bill|connection)\s*(disconnected|cut)|sim\s*(card\s*)?blocked)\b",
            r"(കെവൈസി|kyc|അക്കൗണ്ട് ബ്ലോക്ക്|കറന്റ് കട്ട്)",
        ],
        "en": "The message claims your bank KYC, SIM, or utility service will be blocked unless you act immediately.",
        "ml": "നിങ്ങളുടെ ബാങ്ക് KYC, സിം കാർഡ് അല്ലെങ്കിൽ വൈദ്യുതി ബന്ധം ഉടൻ വിച്ഛേദിക്കപ്പെടുമെന്ന് ഭീഷണിപ്പെടുത്തുന്ന സന്ദേശമാണിത്.",
    },
    {
        "id": "DELIVERY_IMPERSONATION",
        "category": "DELIVERY_IMPERSONATION",
        "severity": "high",
        "weight": 25,
        "patterns": [
            r"\b(parcel|package|delivery|courier|india\s*post|royal\s*mail|evri|dhl|aramex|emirates\s*post)\b.{0,50}\b(address|customs|redelivery|fee|failed|held|link)\b",
        ],
        "en": "The message claims a parcel or courier delivery is held up and asks you to pay a small fee or update your address via a link.",
        "ml": "ഒരു കൊറിയർ അല്ലെങ്കിൽ പാഴ്സൽ തടഞ്ഞുവെച്ചിരിക്കുകയാണെന്നും ലിങ്ക് വഴി ചെറിയൊരു ഫീസ് അടക്കണമെന്നും ആവശ്യപ്പെടുന്നു.",
    },
    {
        "id": "LOTTERY_OR_REFUND_BAIT",
        "category": "LOTTERY_OR_REFUND_SCAM",
        "severity": "high",
        "weight": 25,
        "patterns": [
            r"\b(won|winner|lottery|lucky\s*draw|prize\s*money|cashback|tax\s*refund|claim\s*your\s*reward|unclaimed\s*funds)\b",
            r"(ലോട്ടറി|സമ്മാനം|ക്യാഷ്ബാക്ക്|റീഫണ്ട്)",
        ],
        "en": "The message promises an unexpected prize, lottery win, cashback, or refund.",
        "ml": "പ്രതീക്ഷിക്കാത്ത സമ്മാനം, ലോട്ടറി, ക്യാഷ്ബാക്ക് അല്ലെങ്കിൽ റീഫണ്ട് ലഭിച്ചതായി സന്ദേശം അവകാശപ്പെടുന്നു.",
    },
    {
        "id": "CRYPTO_OR_INVESTMENT_GUARANTEE",
        "category": "INVESTMENT_SCAM",
        "severity": "high",
        "weight": 25,
        "patterns": [
            r"\b(guaranteed\s*(profit|return)|double\s*your\s*money|risk[\s-]*free\s*investment|vip\s*trading\s*group|crypto\s*signal)\b",
        ],
        "en": "The message promotes guaranteed or risk-free investment returns, which is a common investment scam tactic.",
        "ml": "നഷ്ടമില്ലാത്ത ലാഭം അല്ലെങ്കിൽ പണം ഇരട്ടിയാക്കൽ പോലുള്ള വ്യാജ നിക്ഷേപ വാഗ്ദാനങ്ങൾ ഇതിലുണ്ട്.",
    },
    {
        "id": "URGENCY_AND_COERCION",
        "category": "URGENCY",
        "severity": "medium",
        "weight": 15,
        "patterns": [
            r"\b(act\s*now|immediately|within\s*\d+\s*(hours?|mins?|minutes?)|urgent|last\s*warning|final\s*notice|today\s*only)\b",
            r"(ഉടൻ|അവസാന മുന്നറിയിപ്പ്|ഇപ്പോൾ തന്നെ)",
        ],
        "en": "The message creates artificial urgency to pressure you into acting before verifying.",
        "ml": "ചിന്തിക്കാനോ പരിശോധിക്കാനോ സമയം നൽകാതെ ഉടൻ തീരുമാനമെടുക്കാൻ സമ്മർദ്ദം ചെലുത്തുന്നു.",
    },
    {
        "id": "PAYMENT_REQUEST_LANGUAGE",
        "category": "FINANCIAL_SCAM",
        "severity": "medium",
        "weight": 15,
        "patterns": [
            r"\b(pay\s*now|upi|gpay|phonepe|paytm|send\s*money|bank\s*transfer|gift\s*card|steam\s*card|apple\s*card)\b",
            r"(പണം അയക്കുക|യുപിഐ|upi)",
        ],
        "en": "The message asks for a payment, UPI transfer, or gift card.",
        "ml": "പണം അയക്കാനോ UPI ഇടപാട് നടത്താനോ ഗിഫ്റ്റ് കാർഡ് നൽകാനോ ആവശ്യപ്പെടുന്നു.",
    },
]


def _score_to_risk_level(score: int, has_critical: bool, input_len: int) -> RiskLevel:
    if input_len < 8 and score == 0:
        return RiskLevel.INSUFFICIENT_INFO
    if has_critical or score >= 65:
        return RiskLevel.CRITICAL
    if score >= 40:
        return RiskLevel.HIGH
    if score >= 20:
        return RiskLevel.SUSPICIOUS
    if score >= 10:
        return RiskLevel.CAUTION
    return RiskLevel.LOW_OBSERVED_RISK


def _determine_confidence(indicators: list[Indicator], input_len: int) -> ConfidenceLevel:
    if input_len < 12 and not indicators:
        return ConfidenceLevel.LOW
    if len(indicators) >= 2:
        return ConfidenceLevel.MODERATE
    return ConfidenceLevel.LOW


def _build_summary(risk: RiskLevel, language: LanguageCode, input_type: str) -> str:
    en_map = {
        RiskLevel.CRITICAL: "Critical warning: This submission contains strong indicators commonly seen in active scams or account-takeover attempts.",
        RiskLevel.HIGH: "High risk: Multiple scam indicators were detected. Do not click links, share codes, or send money.",
        RiskLevel.SUSPICIOUS: "Suspicious: Some warning signs were found. Verify independently through an official channel before acting.",
        RiskLevel.CAUTION: "Caution: Minor risk signals were observed, or a link/payment destination could not be independently verified.",
        RiskLevel.LOW_OBSERVED_RISK: "Low observed risk: No common scam patterns were matched by our deterministic rules, but CyberSaathi cannot guarantee safety.",
        RiskLevel.INSUFFICIENT_INFO: "Insufficient information: There is not enough detail to assess this submission reliably.",
    }
    ml_map = {
        RiskLevel.CRITICAL: "ഗുരുതരമായ മുന്നറിയിപ്പ്: തട്ടിപ്പുകളിലോ അക്കൗണ്ട് ഹാക്കിംഗിലോ സാധാരണയായി കാണുന്ന ശക്തമായ ലക്ഷണങ്ങൾ ഇതിൽ ഉണ്ട്.",
        RiskLevel.HIGH: "ഉയർന്ന അപകടസാധ്യത: ഒന്നിലധികം തട്ടിപ്പ് ലക്ഷണങ്ങൾ കണ്ടെത്തി. ലിങ്കുകളിൽ ക്ലിക്ക് ചെയ്യുകയോ പണം/OTP നൽകുകയോ ചെയ്യരുത്.",
        RiskLevel.SUSPICIOUS: "സംശയാസ്പദം: ചില അപകട സൂചനകൾ കണ്ടെത്തിയിട്ടുണ്ട്. നടപടിയെടുക്കുന്നതിന് മുമ്പ് ഔദ്യോഗിക മാർഗ്ഗങ്ങളിലൂടെ ഉറപ്പുവരുത്തുക.",
        RiskLevel.CAUTION: "ജാഗ്രത: ചില സംശയാസ്പദമായ ഘടകങ്ങൾ ഉണ്ട്, അല്ലെങ്കിൽ ഉറവിടം സ്വതന്ത്രമായി സ്ഥിരീകരിക്കാൻ കഴിഞ്ഞില്ല.",
        RiskLevel.LOW_OBSERVED_RISK: "കുറഞ്ഞ അപകടസാധ്യത: സാധാരണ തട്ടിപ്പ് ലക്ഷണങ്ങളൊന്നും കണ്ടെത്തിയില്ല; എങ്കിലും ഇത് പൂർണ്ണമായും സുരക്ഷിതമാണെന്ന് ഉറപ്പുനൽകാനാവില്ല.",
        RiskLevel.INSUFFICIENT_INFO: "വിവരങ്ങൾ അപര്യാപ്തം: ഇത് കൃത്യമായി വിലയിരുത്താൻ ആവശ്യമായ വിവരങ്ങൾ ലഭ്യമല്ല.",
    }
    return ml_map[risk] if language == "ml" else en_map[risk]


def _build_actions(risk: RiskLevel, language: LanguageCode, input_type: str) -> tuple[list[str], list[str]]:
    if language == "ml":
        if risk in {RiskLevel.CRITICAL, RiskLevel.HIGH, RiskLevel.SUSPICIOUS}:
            return (
                [
                    "പരിചിതമായ ഔദ്യോഗിക ആപ്പ് അല്ലെങ്കിൽ വെബ്സൈറ്റ് വഴി മാത്രം വിവരങ്ങൾ പരിശോധിക്കുക.",
                    "സന്ദേശം അയച്ചയാളെ ബ്ലോക്ക് ചെയ്യുകയോ അവഗണിക്കുകയോ ചെയ്യുക.",
                    "നിങ്ങൾ ഇതിനകം പണമോ OTP-യോ നൽകിയിട്ടുണ്ടെങ്കിൽ 'I Need Help' വിഭാഗം തുറക്കുക.",
                ],
                [
                    "സന്ദേശത്തിലെ ലിങ്കുകളിൽ ക്ലിക്ക് ചെയ്യരുത്.",
                    "OTP, PIN, പാസ്‌വേഡ് എന്നിവ ഒരിക്കലും പങ്കുവെക്കരുത്.",
                    "AnyDesk പോലുള്ള റിമോട്ട് ആക്സസ് ആപ്പുകൾ ഇൻസ്റ്റാൾ ചെയ്യരുത്.",
                ],
            )
        return (
            [
                "അയച്ചയാളുടെ ഐഡന്റിറ്റി സ്വതന്ത്രമായി ഉറപ്പുവരുത്തുക.",
                "സംശയമുണ്ടെങ്കിൽ ഔദ്യോഗിക കസ്റ്റമർ കെയർ നമ്പറിൽ ബന്ധപ്പെടുക.",
            ],
            [
                "ഉറപ്പില്ലാതെ പണം അയക്കുകയോ വ്യക്തിഗത വിവരങ്ങൾ നൽകുകയോ ചെയ്യരുത്.",
            ],
        )

    if risk in {RiskLevel.CRITICAL, RiskLevel.HIGH, RiskLevel.SUSPICIOUS}:
        return (
            [
                "Verify the request independently using the official app, website, or a known phone number.",
                "Stop replying to the sender and keep screenshots if you need to report it.",
                "If you already shared an OTP or sent money, open the Emergency Centre ('I Need Help') immediately.",
            ],
            [
                "Do not click any links or call phone numbers listed inside the suspicious message.",
                "Do not share OTPs, PINs, passwords, or card details.",
                "Do not install remote screen-sharing apps (such as AnyDesk or TeamViewer).",
            ],
        )
    return (
        [
            "Confirm the sender's identity through a trusted, independent channel before taking action.",
            "Double-check the website address carefully before entering any personal details.",
        ],
        [
            "Never share sensitive codes or send money based solely on an unsolicited message.",
        ],
    )


def _build_limitations(language: LanguageCode, source_availability: SourceAvailability) -> list[str]:
    if language == "ml":
        return [
            "അയച്ചയാളുടെ യഥാർത്ഥ ഐഡന്റിറ്റി സ്വതന്ത്രമായി സ്ഥിരീകരിക്കാൻ കഴിഞ്ഞിട്ടില്ല.",
            "ബാഹ്യ URL റെപ്യൂട്ടേഷൻ സേവനങ്ങൾ നിലവിൽ ലഭ്യമല്ലാത്തതിനാൽ പ്രാദേശിക സുരക്ഷാ നിയമങ്ങൾ മാത്രമാണ് ഉപയോഗിച്ചത്.",
            "ഏതെങ്കിലും സന്ദേശമോ വെബ്സൈറ്റോ 100% സുരക്ഷിതമാണെന്ന് CyberSaathi ഒരിക്കലും ഉറപ്പുനൽകുന്നില്ല.",
        ]
    return [
        "The identity of the sender could not be independently verified.",
        "External live threat-intelligence feeds are not configured in this environment; assessment relies on deterministic local rules.",
        "CyberSaathi never guarantees that any message, link, or contact is safe.",
    ]


def evaluate_message(
    assessment_id: str,
    access_token: str,
    text: str,
    language: LanguageCode,
    region: RegionCode,
) -> AssessmentResponse:
    settings = get_settings()
    redacted_text, pii_detected = redact_pii(text)
    indicators: list[Indicator] = []
    score = 0
    has_critical = False
    top_category = "GENERAL_CHECK"
    top_weight = 0

    for rule in MESSAGE_RULES:
        matched = any(re.search(pat, text, re.IGNORECASE) for pat in rule["patterns"])
        if matched:
            indicators.append(
                Indicator(
                    type=rule["id"],
                    severity=rule["severity"],
                    description=rule[language],
                )
            )
            score += rule["weight"]
            if rule["severity"] == "critical":
                has_critical = True
            if rule["weight"] > top_weight:
                top_weight = rule["weight"]
                top_category = rule["category"]

    # Also inspect any embedded URLs inside the message
    urls = _URL_IN_TEXT_RE.findall(text)
    for raw_u in urls[:3]:
        _, url_findings = analyze_url_structure(raw_u)
        for f in url_findings:
            indicators.append(
                Indicator(
                    type=f["type"],
                    severity=f["severity"],
                    description=f[language],
                )
            )
            score += 25 if f["severity"] in {"high", "critical"} else 12
            if f["severity"] == "critical":
                has_critical = True

    risk_level = _score_to_risk_level(score, has_critical, len(text.strip()))
    confidence = _determine_confidence(indicators, len(text.strip()))
    recommended, avoid = _build_actions(risk_level, language, "message")
    source_avail = SourceAvailability()

    missing = (
        ["അയച്ചയാളുടെ ഔദ്യോഗിക വിവരങ്ങൾ", "തത്സമയ URL റെപ്യൂട്ടേഷൻ പരിശോധന"]
        if language == "ml"
        else ["Verified sender identity", "Live external URL reputation lookup"]
    )

    return AssessmentResponse(
        assessment_id=assessment_id,
        access_token=access_token,
        input_type="message",
        language=language,
        region=region,
        risk_level=risk_level,
        confidence=confidence,
        category=top_category if indicators else "NO_SPECIFIC_SCAM_PATTERN",
        summary=_build_summary(risk_level, language, "message"),
        indicators=indicators,
        conflicting_evidence=[],
        missing_information=missing,
        recommended_actions=recommended,
        actions_to_avoid=avoid,
        official_resources=get_official_resources(region),
        limitations=_build_limitations(language, source_avail),
        redacted_preview=redacted_text[:400],
        pii_detected=pii_detected,
        analyzed_at=datetime.now(timezone.utc),
        engine_version=settings.engine_version,
        source_availability=source_avail,
    )


def evaluate_url(
    assessment_id: str,
    access_token: str,
    raw_url: str,
    language: LanguageCode,
    region: RegionCode,
) -> AssessmentResponse:
    settings = get_settings()
    details, findings = analyze_url_structure(raw_url)
    indicators: list[Indicator] = []
    score = 0
    has_critical = False

    for f in findings:
        indicators.append(Indicator(type=f["type"], severity=f["severity"], description=f[language]))
        if f["severity"] == "critical":
            has_critical = True
            score += 45
        elif f["severity"] == "high":
            score += 30
        else:
            score += 15

    risk_level = _score_to_risk_level(score, has_critical, len(raw_url.strip()))
    confidence = _determine_confidence(indicators, len(raw_url.strip()))
    recommended, avoid = _build_actions(risk_level, language, "url")
    source_avail = SourceAvailability()

    return AssessmentResponse(
        assessment_id=assessment_id,
        access_token=access_token,
        input_type="url",
        language=language,
        region=region,
        risk_level=risk_level,
        confidence=confidence,
        category="BRAND_IMPERSONATION" if details.lookalike_brand else "URL_SAFETY_CHECK",
        summary=_build_summary(risk_level, language, "url"),
        indicators=indicators,
        conflicting_evidence=[],
        missing_information=(
            ["Live external domain reputation & WHOIS/RDAP age"]
            if language == "en"
            else ["തത്സമയ ഡൊമെയ്ൻ റെപ്യൂട്ടേഷൻ വിവരങ്ങൾ"]
        ),
        recommended_actions=recommended,
        actions_to_avoid=avoid,
        official_resources=get_official_resources(region),
        limitations=_build_limitations(language, source_avail),
        url_details=details,
        analyzed_at=datetime.now(timezone.utc),
        engine_version=settings.engine_version,
        source_availability=source_avail,
    )


def evaluate_qr(
    assessment_id: str,
    access_token: str,
    payload: str,
    language: LanguageCode,
    region: RegionCode,
) -> AssessmentResponse:
    settings = get_settings()
    qr_details, findings = analyze_qr_payload(payload, language)
    indicators: list[Indicator] = []
    score = 0
    has_critical = False

    for f in findings:
        indicators.append(Indicator(type=f["type"], severity=f["severity"], description=f[language]))
        if f["severity"] == "critical":
            has_critical = True
            score += 45
        elif f["severity"] == "high":
            score += 30
        else:
            score += 15

    risk_level = _score_to_risk_level(score, has_critical, len(payload.strip()))
    confidence = _determine_confidence(indicators, len(payload.strip()))
    recommended, avoid = _build_actions(risk_level, language, "qr")
    source_avail = SourceAvailability()

    return AssessmentResponse(
        assessment_id=assessment_id,
        access_token=access_token,
        input_type="qr",
        language=language,
        region=region,
        risk_level=risk_level,
        confidence=confidence,
        category=f"QR_{qr_details.payload_type}",
        summary=_build_summary(risk_level, language, "qr"),
        indicators=indicators,
        conflicting_evidence=[],
        missing_information=(
            ["Physical merchant or sender verification"]
            if language == "en"
            else ["QR കോഡ് നൽകിയ വ്യക്തിയുടെയോ സ്ഥാപനത്തിന്റെയോ സ്ഥിരീകരണം"]
        ),
        recommended_actions=recommended,
        actions_to_avoid=avoid,
        official_resources=get_official_resources(region),
        limitations=_build_limitations(language, source_avail),
        qr_details=qr_details,
        analyzed_at=datetime.now(timezone.utc),
        engine_version=settings.engine_version,
        source_availability=source_avail,
    )
