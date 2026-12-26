import re
from datetime import datetime, timezone

from app.core.config import get_settings
from app.core.security import redact_pii
from app.engines.confidence_engine import assess_confidence
from app.engines.context_analyser import analyse_sentence_context
from app.engines.evidence_aggregator import EvidenceFinding, deduplicate_evidence
from app.engines.language_detector import detect_language
from app.engines.normalisation import normalize_text, split_sentences
from app.engines.qr_checker import analyze_qr_payload
from app.engines.rules.credential_rules import evaluate_credential_rules
from app.engines.rules.other_rules import evaluate_other_rules
from app.engines.rules.recruitment_rules import evaluate_recruitment_rules
from app.engines.url_checker import analyze_url_structure
from app.schemas.analysis import (
    AssessmentResponse,
    Indicator,
    LanguageCode,
    RegionCode,
    RiskLevel,
    SourceAvailability,
)
from app.services.emergency import get_official_resources

_URL_IN_TEXT_RE = re.compile(r"(https?://[^\s<>\"']+|www\.[^\s<>\"']+)", re.IGNORECASE)

RULE_TRANSLATIONS: dict[str, dict[str, str]] = {
    "CREDENTIAL_HARVESTING": {
        "en": "The message asks you to send or share an OTP, PIN, password, or card code. Legitimate banks and services never ask you to share these.",
        "ml": "സന്ദേശത്തിൽ OTP, PIN, പാസ്‌വേഡ് അല്ലെങ്കിൽ CVV അയക്കാൻ ആവശ്യപ്പെടുന്നു. യഥാർത്ഥ ബാങ്കുകളോ സേവനങ്ങളോ ഇവ ഒരിക്കലും ചോദിക്കില്ല.",
    },
    "REMOTE_ACCESS_APP": {
        "en": "The message instructs you to install or use remote screen-sharing software (such as AnyDesk or TeamViewer), which scammers use to take over banking apps.",
        "ml": "AnyDesk അല്ലെങ്കിൽ TeamViewer പോലുള്ള റിമോട്ട് സ്ക്രീൻ-ഷെയറിംഗ് ആപ്പുകൾ ഇൻസ്റ്റാൾ ചെയ്യാൻ ആവശ്യപ്പെടുന്നു. തട്ടിപ്പുകാർ ഫോൺ നിയന്ത്രിക്കാൻ ഇത് ഉപയോഗിക്കാറുണ്ട്.",
    },
    "RECRUITMENT_FEE_REPORTED": {
        "en": "You described a job offer requesting an advance or registration fee. Legitimate employers do not charge candidates fees to get hired.",
        "ml": "ജോലി വാഗ്ദാനത്തിനായി മുൻകൂർ രജിസ്ട്രേഷൻ ഫീസ് ആവശ്യപ്പെട്ടതായി നിങ്ങൾ സൂചിപ്പിച്ചു. നിയമാനുസൃതമായ സ്ഥാപനങ്ങൾ ജോലിക്കായി ഫീസ് ഈടാക്കാറില്ല.",
    },
    "RECRUITMENT_FEE_REQUEST": {
        "en": "The message asks for a registration, training, or visa fee before hiring — a classic recruitment scam indicator.",
        "ml": "ജോലി നൽകുന്നതിന് മുമ്പ് രജിസ്ട്രേഷൻ അല്ലെങ്കിൽ വിസ ഫീസ് ആവശ്യപ്പെടുന്നത് തൊഴിൽ തട്ടിപ്പിന്റെ പ്രധാന ലക്ഷണമാണ്.",
    },
    "TASK_OR_DAILY_INCOME_BAIT": {
        "en": "The message promotes unrealistic daily income for simple online tasks, which is commonly used in task-based advance-fee scams.",
        "ml": "ലളിതമായ ഓൺലൈൻ ജോലികൾക്ക് അമിതമായ ദിവസവരുമാനം വാഗ്ദാനം ചെയ്യുന്നത് ടാസ്ക് തട്ടിപ്പുകളുടെ ലക്ഷണമാണ്.",
    },
    "GOVERNMENT_COERCION": {
        "en": "The message uses government, police, or legal threats (such as 'digital arrest' or seized parcels). Authorities never demand money over chat or video calls.",
        "ml": "പോലീസ്, കസ്റ്റംസ്, 'ഡിജിറ്റൽ അറസ്റ്റ്' തുടങ്ങിയ ഭീഷണികൾ ഇതിൽ ഉണ്ട്. അധികാരികൾ ഒരിക്കലും ചാറ്റിലൂടെയോ വീഡിയോ കോളിലൂടെയോ പണം ആവശ്യപ്പെടില്ല.",
    },
    "ACCOUNT_OR_KYC_THREAT": {
        "en": "The message threatens that your bank account, KYC, SIM, or utility service will be blocked.",
        "ml": "നിങ്ങളുടെ ബാങ്ക് അക്കൗണ്ട്, KYC, സിം അല്ലെങ്കിൽ സേവനം ബ്ലോക്ക് ആകുമെന്ന് ഭീഷണിപ്പെടുത്തുന്നു.",
    },
    "DELIVERY_IMPERSONATION": {
        "en": "The message claims a parcel delivery is held up and asks for a fee or address update via a link.",
        "ml": "പാഴ്സൽ തടഞ്ഞുവെച്ചിരിക്കുകയാണെന്നും ലിങ്ക് വഴി ഫീസോ വിലാസമോ നൽകണമെന്നും ആവശ്യപ്പെടുന്നു.",
    },
    "URGENCY_PRESSURE": {
        "en": "The message creates artificial urgency to pressure you into acting before verifying.",
        "ml": "പരിശോധിക്കാൻ സമയം നൽകാതെ ഉടൻ നടപടിയെടുക്കാൻ സമ്മർദ്ദം ചെലുത്തുന്നു.",
    },
    "FINANCIAL_BAIT_OR_PAYMENT": {
        "en": "The message contains payment demands, unexpected prize/refund claims, or guaranteed investment return promises.",
        "ml": "പണം ആവശ്യപ്പെടുകയോ സമ്മാനം/റീഫണ്ട് അല്ലെങ്കിൽ ഉറപ്പായ ലാഭം വാഗ്ദാനം ചെയ്യുകയോ ചെയ്യുന്നു.",
    },
}

COUNTER_EVIDENCE_TRANSLATIONS: dict[str, dict[str, str]] = {
    "PROTECTIVE_ADVICE": {
        "en": "The message includes security-awareness advice warning against sharing OTPs or passwords.",
        "ml": "OTP അല്ലെങ്കിൽ പാസ്‌വേഡ് പങ്കുവെക്കരുതെന്ന സുരക്ഷാ മുന്നറിയിപ്പ് സന്ദേശത്തിൽ ഉണ്ട്.",
    },
    "INFORMATIONAL_OTP": {
        "en": "The text resembles an informational authentication notice (such as an expiry window) without a reply/link demand.",
        "ml": "ഇതൊരു സാധാരണ OTP അറിയിപ്പ് പോലെയാണ് കാണപ്പെടുന്നത്; ലിങ്കോ മറുപടിയോ ആവശ്യപ്പെടുന്നില്ല.",
    },
}


def _score_to_risk_level(score: int, has_critical: bool, input_len: int) -> RiskLevel:
    if input_len < 6 and score == 0:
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


def build_summary(risk: RiskLevel, language: LanguageCode) -> str:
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


def build_actions(risk: RiskLevel, language: LanguageCode) -> tuple[list[str], list[str]]:
    if language == "ml":
        if risk in {RiskLevel.CRITICAL, RiskLevel.HIGH, RiskLevel.SUSPICIOUS}:
            return (
                [
                    "പരിചിതമായ ഔദ്യോഗിക ആപ്പ് അല്ലെങ്കിൽ വെബ്സൈറ്റ് വഴി മാത്രം വിവരങ്ങൾ പരിശോധിക്കുക.",
                    "സന്ദേശം അയച്ചയാളെ ബ്ലോക്ക് ചെയ്യുകയോ അവഗണിക്കുകയോ ചെയ്യുക.",
                    "നിങ്ങൾ ഇതിനകം പണമോ OTP-യോ നൽകിയിട്ടുണ്ടെങ്കിൽ 'സഹായം വേണം' വിഭാഗം തുറക്കുക.",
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
            ["ഉറപ്പില്ലാതെ പണം അയക്കുകയോ വ്യക്തിഗത വിവരങ്ങൾ നൽകുകയോ ചെയ്യരുത്."],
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
        ["Never share sensitive codes or send money based solely on an unsolicited message."],
    )


def build_limitations(language: LanguageCode) -> list[str]:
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
    normalized = normalize_text(text)
    detected_lang = detect_language(normalized)
    redacted_text, pii_detected = redact_pii(normalized)

    sentences = split_sentences(normalized)
    raw_findings: list[EvidenceFinding] = []
    counter_codes: list[str] = []

    for sentence in sentences:
        ctx = analyse_sentence_context(sentence)
        if ctx.is_protective_advice and "PROTECTIVE_ADVICE" not in counter_codes:
            counter_codes.append("PROTECTIVE_ADVICE")
        if ctx.is_informational_otp and "INFORMATIONAL_OTP" not in counter_codes:
            counter_codes.append("INFORMATIONAL_OTP")

        raw_findings.extend(evaluate_credential_rules(ctx))
        raw_findings.extend(evaluate_recruitment_rules(ctx))
        raw_findings.extend(evaluate_other_rules(ctx))

    # Inspect embedded URLs
    urls = _URL_IN_TEXT_RE.findall(normalized)
    for raw_u in urls[:3]:
        _, url_findings = analyze_url_structure(raw_u)
        for uf in url_findings:
            raw_findings.append(
                EvidenceFinding(
                    rule_id=uf["type"],
                    evidence_group=f"URL_{uf['type']}",
                    category="PHISHING_URL",
                    severity=uf["severity"],
                    weight=30 if uf["severity"] in {"high", "critical"} else 15,
                    en=uf["en"],
                    ml=uf["ml"],
                )
            )

    deduped = deduplicate_evidence(raw_findings)
    indicators: list[Indicator] = []
    score = 0
    has_critical = False
    categories_ordered: list[str] = []

    for f in deduped:
        desc = f.ml if language == "ml" else f.en
        indicators.append(Indicator(type=f.rule_id, severity=f.severity, description=desc))
        score += f.weight
        if f.severity == "critical":
            has_critical = True
        if f.category not in categories_ordered:
            categories_ordered.append(f.category)

    counter_evidence = [COUNTER_EVIDENCE_TRANSLATIONS[c][language] for c in counter_codes]
    risk_level = _score_to_risk_level(score, has_critical, len(normalized))
    confidence = assess_confidence(indicators, counter_evidence, len(normalized))
    recommended, avoid = build_actions(risk_level, language)

    primary_category = categories_ordered[0] if categories_ordered else (
        "SECURITY_AWARENESS" if "PROTECTIVE_ADVICE" in counter_codes else "NO_SPECIFIC_SCAM_PATTERN"
    )
    secondary_categories = categories_ordered[1:]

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
        detected_language=detected_lang,
        region=region,
        risk_level=risk_level,
        confidence=confidence,
        category=primary_category,
        secondary_categories=secondary_categories,
        summary=build_summary(risk_level, language),
        indicators=indicators,
        conflicting_evidence=counter_evidence,
        missing_information=missing,
        recommended_actions=recommended,
        actions_to_avoid=avoid,
        official_resources=get_official_resources(region),
        limitations=build_limitations(language),
        redacted_preview=redacted_text[:400],
        pii_detected=pii_detected,
        analyzed_at=datetime.now(timezone.utc),
        engine_version=settings.engine_version,
        rule_version="2.0.0",
        source_availability=SourceAvailability(),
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
    confidence = assess_confidence(indicators, [], len(raw_url.strip()))
    recommended, avoid = build_actions(risk_level, language)

    return AssessmentResponse(
        assessment_id=assessment_id,
        access_token=access_token,
        input_type="url",
        language=language,
        detected_language="en",
        region=region,
        risk_level=risk_level,
        confidence=confidence,
        category="BRAND_IMPERSONATION" if details.lookalike_brand else "URL_SAFETY_CHECK",
        secondary_categories=[],
        summary=build_summary(risk_level, language),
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
        limitations=build_limitations(language),
        url_details=details,
        analyzed_at=datetime.now(timezone.utc),
        engine_version=settings.engine_version,
        rule_version="2.0.0",
        source_availability=SourceAvailability(),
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
    confidence = assess_confidence(indicators, [], len(payload.strip()))
    recommended, avoid = build_actions(risk_level, language)

    return AssessmentResponse(
        assessment_id=assessment_id,
        access_token=access_token,
        input_type="qr",
        language=language,
        detected_language="en",
        region=region,
        risk_level=risk_level,
        confidence=confidence,
        category=f"QR_{qr_details.payload_type}",
        secondary_categories=[],
        summary=build_summary(risk_level, language),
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
        limitations=build_limitations(language),
        qr_details=qr_details,
        analyzed_at=datetime.now(timezone.utc),
        engine_version=settings.engine_version,
        rule_version="2.0.0",
        source_availability=SourceAvailability(),
    )
