import re
from app.engines.context_analyser import SentenceContext
from app.engines.evidence_aggregator import EvidenceFinding

_CREDENTIAL_REQUEST_PATTERNS = [
    re.compile(r"\b(share|send|give|verify|confirm|enter|update|tell)\b.{0,30}\b(otp|pin|cvv|password|passcode|mpin)\b", re.IGNORECASE),
    re.compile(r"\b(otp|pin|cvv|mpin)\b.{0,35}\b(share|send|required|immediately|ippo|ayakku|ayakkuka|tharu)\b", re.IGNORECASE),
    re.compile(r"(ഒടിപി|പിൻ|പാസ്‌വേഡ്|otp)\s*[:\-]?\s*\d{0,8}\s*(അയക്കൂ|നൽകൂ|പറയൂ|ഷെയർ ചെയ്യൂ)", re.IGNORECASE),
]

_REMOTE_ACCESS_PATTERNS = [
    re.compile(r"\b(install|download|open|use|share\s+code)\b.{0,35}\b(anydesk|teamviewer|quicksupport|rustdesk|screen\s*share)\b", re.IGNORECASE),
]


def evaluate_credential_rules(ctx: SentenceContext) -> list[EvidenceFinding]:
    """Evaluate credential-harvesting and remote-access takeover indicators."""
    findings: list[EvidenceFinding] = []

    # Never flag protective advice or purely informational OTP notifications as credential harvesting
    if not ctx.is_protective_advice and not ctx.is_informational_otp:
        if any(p.search(ctx.text) for p in _CREDENTIAL_REQUEST_PATTERNS):
            findings.append(
                EvidenceFinding(
                    rule_id="CREDENTIAL_HARVESTING",
                    evidence_group="CREDENTIALS",
                    category="ACCOUNT_TAKEOVER",
                    severity="critical",
                    weight=45,
                    en="The message asks you to send or share an OTP, PIN, password, or card code. Legitimate banks and services never ask you to share these.",
                    ml="സന്ദേശത്തിൽ OTP, PIN, പാസ്‌വേഡ് അല്ലെങ്കിൽ CVV അയക്കാൻ ആവശ്യപ്പെടുന്നു. യഥാർത്ഥ ബാങ്കുകളോ സേവനങ്ങളോ ഇവ ഒരിക്കലും ചോദിക്കില്ല.",
                )
            )

    if any(p.search(ctx.text) for p in _REMOTE_ACCESS_PATTERNS):
        findings.append(
            EvidenceFinding(
                rule_id="REMOTE_ACCESS_APP",
                evidence_group="REMOTE_TAKEOVER",
                category="ACCOUNT_TAKEOVER",
                severity="critical",
                weight=45,
                en="The message instructs you to install or use remote screen-sharing software (such as AnyDesk or TeamViewer), which scammers use to take over banking apps.",
                ml="AnyDesk അല്ലെങ്കിൽ TeamViewer പോലുള്ള റിമോട്ട് സ്ക്രീൻ-ഷെയറിംഗ് ആപ്പുകൾ ഇൻസ്റ്റാൾ ചെയ്യാൻ ആവശ്യപ്പെടുന്നു. തട്ടിപ്പുകാർ ഫോൺ നിയന്ത്രിക്കാൻ ഇത് ഉപയോഗിക്കാറുണ്ട്.",
            )
        )

    return findings
