import re
from app.engines.context_analyser import SentenceContext
from app.engines.evidence_aggregator import EvidenceFinding

_GOVT_COERCION_PATTERNS = [
    re.compile(r"\b(digital\s*arrest|cbi|ncb|ed\s*notice|customs\s*seized|trai|cyber\s*cell|arrest\s*warrant|money\s*laundering|aadhaar\s*blocked)\b", re.IGNORECASE),
    re.compile(r"\b(hmrc|home\s*office|visa\s*cancelled|deportation\s*notice|dubai\s*police\s*fine|cid\s*uae)\b", re.IGNORECASE),
    re.compile(r"(ഡിജിറ്റൽ അറസ്റ്റ്|അറസ്റ്റ് വാറണ്ട്|കസ്റ്റംസ്)", re.IGNORECASE),
]

_BANK_BLOCK_THREAT_PATTERNS = [
    re.compile(r"\b(kyc\s*(update|expired|pending|suspended)|account\s*(will\s*be\s*)?(blocked|suspended|frozen|deactivated)|block\s*aavum|ബ്ലോക്ക് ആകും)\b", re.IGNORECASE),
    re.compile(r"\b(electricity\s*(bill|connection)\s*(disconnected|cut)|sim\s*(card\s*)?blocked)\b", re.IGNORECASE),
]

_DELIVERY_PATTERNS = [
    re.compile(r"\b(parcel|package|delivery|courier|india\s*post|royal\s*mail|evri|dhl|aramex|emirates\s*post)\b.{0,50}\b(address|customs|redelivery|fee|failed|held|link)\b", re.IGNORECASE),
]

_URGENCY_PATTERNS = [
    re.compile(r"\b(act\s*now|immediately|within\s*\d+\s*(hours?|mins?|minutes?)|urgent|last\s*warning|final\s*notice|today\s*only)\b", re.IGNORECASE),
    re.compile(r"(ഉടൻ|അവസാന മുന്നറിയിപ്പ്|ഇപ്പോൾ തന്നെ)", re.IGNORECASE),
]

_FINANCIAL_PATTERNS = [
    re.compile(r"\b(pay\s*now|send\s*money|bank\s*transfer|gift\s*card|steam\s*card|apple\s*card|upi\s*collect)\b", re.IGNORECASE),
    re.compile(r"\b(won|winner|lottery|lucky\s*draw|prize\s*money|cashback|tax\s*refund|claim\s*your\s*reward|unclaimed\s*funds)\b", re.IGNORECASE),
    re.compile(r"\b(guaranteed\s*(profit|return)|double\s*your\s*money|risk[\s-]*free\s*investment|vip\s*trading\s*group|crypto\s*signal)\b", re.IGNORECASE),
]


def evaluate_other_rules(ctx: SentenceContext) -> list[EvidenceFinding]:
    """Evaluate government coercion, banking/KYC threats, delivery, urgency, and financial bait."""
    findings: list[EvidenceFinding] = []
    t = ctx.text

    if any(p.search(t) for p in _GOVT_COERCION_PATTERNS):
        findings.append(
            EvidenceFinding(
                rule_id="GOVERNMENT_COERCION",
                evidence_group="COERCION",
                category="GOVERNMENT_IMPERSONATION",
                severity="critical",
                weight=45,
                en="The message uses government, police, or legal threats (such as 'digital arrest' or seized parcels). Authorities never demand money over chat or video calls.",
                ml="പോലീസ്, കസ്റ്റംസ്, 'ഡിജിറ്റൽ അറസ്റ്റ്' തുടങ്ങിയ ഭീഷണികൾ ഇതിൽ ഉണ്ട്. അധികാരികൾ ഒരിക്കലും ചാറ്റിലൂടെയോ വീഡിയോ കോളിലൂടെയോ പണം ആവശ്യപ്പെടില്ല.",
            )
        )

    if any(p.search(t) for p in _BANK_BLOCK_THREAT_PATTERNS):
        findings.append(
            EvidenceFinding(
                rule_id="ACCOUNT_OR_KYC_THREAT",
                evidence_group="ACCOUNT_THREAT",
                category="BANKING_IMPERSONATION",
                severity="high",
                weight=25,
                en="The message threatens that your bank account, KYC, SIM, or utility service will be blocked.",
                ml="നിങ്ങളുടെ ബാങ്ക് അക്കൗണ്ട്, KYC, സിം അല്ലെങ്കിൽ സേവനം ബ്ലോക്ക് ആകുമെന്ന് ഭീഷണിപ്പെടുത്തുന്നു.",
            )
        )

    if any(p.search(t) for p in _DELIVERY_PATTERNS):
        findings.append(
            EvidenceFinding(
                rule_id="DELIVERY_IMPERSONATION",
                evidence_group="DELIVERY",
                category="DELIVERY_IMPERSONATION",
                severity="high",
                weight=28,
                en="The message claims a parcel delivery is held up and asks for a fee or address update via a link.",
                ml="പാഴ്സൽ തടഞ്ഞുവെച്ചിരിക്കുകയാണെന്നും ലിങ്ക് വഴി ഫീസോ വിലാസമോ നൽകണമെന്നും ആവശ്യപ്പെടുന്നു.",
            )
        )

    if any(p.search(t) for p in _URGENCY_PATTERNS) and not ctx.is_informational_otp:
        findings.append(
            EvidenceFinding(
                rule_id="URGENCY_PRESSURE",
                evidence_group="URGENCY",
                category="URGENCY",
                severity="medium",
                weight=15,
                en="The message creates artificial urgency to pressure you into acting before verifying.",
                ml="പരിശോധിക്കാൻ സമയം നൽകാതെ ഉടൻ നടപടിയെടുക്കാൻ സമ്മർദ്ദം ചെലുത്തുന്നു.",
            )
        )

    if any(p.search(t) for p in _FINANCIAL_PATTERNS):
        findings.append(
            EvidenceFinding(
                rule_id="FINANCIAL_BAIT_OR_PAYMENT",
                evidence_group="FINANCIAL",
                category="FINANCIAL_SCAM",
                severity="high",
                weight=25,
                en="The message contains payment demands, unexpected prize/refund claims, or guaranteed investment return promises.",
                ml="പണം ആവശ്യപ്പെടുകയോ സമ്മാനം/റീഫണ്ട് അല്ലെങ്കിൽ ഉറപ്പായ ലാഭം വാഗ്ദാനം ചെയ്യുകയോ ചെയ്യുന്നു.",
            )
        )

    return findings
