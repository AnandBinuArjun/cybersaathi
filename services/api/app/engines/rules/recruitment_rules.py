import re
from app.engines.context_analyser import SentenceContext
from app.engines.evidence_aggregator import EvidenceFinding

_RECRUITMENT_FEE_PATTERNS = [
    re.compile(r"\b(registration\s*fee|training\s*fee|security\s*deposit|processing\s*fee|laptop\s*deposit|visa\s*fee|advance\s*registration\s*fee)\b", re.IGNORECASE),
    re.compile(r"(രജിസ്ട്രേഷൻ ഫീസ്|ട്രെയിനിംഗ് ഫീസ്|സെക്യൂരിറ്റി ഡെപ്പോസിറ്റ്)", re.IGNORECASE),
]

_TASK_SCAM_PATTERNS = [
    re.compile(r"\b(part[\s-]*time\s*job|work\s*from\s*home|telegram\s*task|like\s*videos)\b.{0,50}\b(earn|daily|per\s*day|rs\.?|inr|aed|£|\$)\b", re.IGNORECASE),
    re.compile(r"\b(earn|income)\s*(rs\.?|inr|aed|£|\$)?\s*\d{3,6}\s*(daily|per\s*day)\b", re.IGNORECASE),
]


def evaluate_recruitment_rules(ctx: SentenceContext) -> list[EvidenceFinding]:
    """Evaluate recruitment advance-fee fraud without flagging ordinary job talk."""
    findings: list[EvidenceFinding] = []
    if any(p.search(ctx.text) for p in _RECRUITMENT_FEE_PATTERNS):
        if ctx.is_user_report:
            findings.append(
                EvidenceFinding(
                    rule_id="RECRUITMENT_FEE_REPORTED",
                    evidence_group="RECRUITMENT_FEE",
                    category="RECRUITMENT_FRAUD",
                    severity="high",
                    weight=35,
                    en="You described a job offer requesting an advance or registration fee. Legitimate employers do not charge candidates fees to get hired.",
                    ml="ജോലി വാഗ്ദാനത്തിനായി മുൻകൂർ രജിസ്ട്രേഷൻ ഫീസ് ആവശ്യപ്പെട്ടതായി നിങ്ങൾ സൂചിപ്പിച്ചു. നിയമാനുസൃതമായ സ്ഥാപനങ്ങൾ ജോലിക്കായി ഫീസ് ഈടാക്കാറില്ല.",
                )
            )
        else:
            findings.append(
                EvidenceFinding(
                    rule_id="RECRUITMENT_FEE_REQUEST",
                    evidence_group="RECRUITMENT_FEE",
                    category="RECRUITMENT_FRAUD",
                    severity="high",
                    weight=35,
                    en="The message asks for a registration, training, or visa fee before hiring — a classic recruitment scam indicator.",
                    ml="ജോലി നൽകുന്നതിന് മുമ്പ് രജിസ്ട്രേഷൻ അല്ലെങ്കിൽ വിസ ഫീസ് ആവശ്യപ്പെടുന്നത് തൊഴിൽ തട്ടിപ്പിന്റെ പ്രധാന ലക്ഷണമാണ്.",
                )
            )

    if any(p.search(ctx.text) for p in _TASK_SCAM_PATTERNS):
        findings.append(
            EvidenceFinding(
                rule_id="TASK_OR_DAILY_INCOME_BAIT",
                evidence_group="RECRUITMENT_BAIT",
                category="RECRUITMENT_FRAUD",
                severity="high",
                weight=30,
                en="The message promotes unrealistic daily income for simple online tasks, which is commonly used in task-based advance-fee scams.",
                ml="ലളിതമായ ഓൺലൈൻ ജോലികൾക്ക് അമിതമായ ദിവസവരുമാനം വാഗ്ദാനം ചെയ്യുന്നത് ടാസ്ക് തട്ടിപ്പുകളുടെ ലക്ഷണമാണ്.",
            )
        )
    return findings
