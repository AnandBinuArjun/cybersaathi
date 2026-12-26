import re
from dataclasses import dataclass

_PROTECTIVE_PATTERNS = [
    re.compile(r"\b(never|do\s+not|don't|avoid|refuse\s+to)\s+(share|send|give|disclose|tell|enter)\b.{0,35}\b(otp|pin|cvv|password|passcode|mpin|code)\b", re.IGNORECASE),
    re.compile(r"(ഒടിപി|otp|പിൻ|pin|പാസ്‌വേഡ്).{0,35}(പങ്കുവെക്കരുത്|അയക്കരുത്|പറയരുത്|നൽകരുത്|ഷെയർ ചെയ്യരുത്)", re.IGNORECASE),
    re.compile(r"\b(otp|pin|password)\s+aarkkum\s+(kodukkaruthu|parayaruthu|ayakkalle)\b", re.IGNORECASE),
]

_INFORMATIONAL_OTP_PATTERNS = [
    re.compile(r"\b(your|the)\s+(otp|verification\s+code|one[\s-]*time\s+password)\b.{0,40}\b(expires?\s+in|is\s+valid\s+for|is\s+\d{4,8})\b", re.IGNORECASE),
    re.compile(r"\bdo\s+not\s+share\s+it\s+with\s+anyone\b", re.IGNORECASE),
]

_USER_REPORTING_PATTERNS = [
    re.compile(r"\b(i\s+received|someone\s+sent\s+me|got\s+a\s+message|they\s+are\s+asking|was\s+asked\s+to\s+pay|asking\s+for\s+an?\s+advance)\b", re.IGNORECASE),
]


@dataclass
class SentenceContext:
    text: str
    is_protective_advice: bool
    is_informational_otp: bool
    is_user_report: bool


def analyse_sentence_context(sentence: str) -> SentenceContext:
    """Classify sentence-level intent context to prevent false positives."""
    is_protective = any(p.search(sentence) for p in _PROTECTIVE_PATTERNS)
    is_info_otp = any(p.search(sentence) for p in _INFORMATIONAL_OTP_PATTERNS)
    is_user_report = any(p.search(sentence) for p in _USER_REPORTING_PATTERNS)
    return SentenceContext(
        text=sentence,
        is_protective_advice=is_protective,
        is_informational_otp=is_info_otp,
        is_user_report=is_user_report,
    )
