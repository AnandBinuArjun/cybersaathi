import re
from typing import Literal

DetectedLanguage = Literal["en", "ml", "manglish", "mixed", "unknown"]

_MALAYALAM_CHAR_RE = re.compile(r"[\u0D00-\u0D7F]")
_LATIN_CHAR_RE = re.compile(r"[A-Za-z]")
_MANGLISH_TOKENS = {
    "njan", "njn", "joli", "veettil", "ethi", "kazhinju", "aarkkum", "kodukkaruthu",
    "ayakku", "ayakkuka", "ippo", "ippol", "aavum", "aakum", "ningalude", "ente",
    "panam", "paisa", "kitti", "tharum", "cheyyuka", "cheyyaruthu", "venda",
    "venda", "allenkil", "udane", "vilikkuka", "sammanam", "suhruthe", "amma",
}


def detect_language(text: str) -> DetectedLanguage:
    """Detect English, Malayalam, Manglish, or mixed-language content."""
    if not text.strip():
        return "unknown"

    has_ml = bool(_MALAYALAM_CHAR_RE.search(text))
    has_latin = bool(_LATIN_CHAR_RE.search(text))

    words = set(re.findall(r"[a-z]+", text.lower()))
    manglish_hits = len(words & _MANGLISH_TOKENS)

    if has_ml and has_latin:
        # Check if Latin is substantial beyond a single acronym like OTP
        latin_words = [w for w in re.findall(r"[A-Za-z]+", text) if w.lower() not in {"otp", "pin", "kyc", "upi", "cvv", "sms"}]
        if latin_words:
            return "mixed"
        return "ml"
    if has_ml:
        return "ml"
    if manglish_hits >= 2:
        return "manglish"
    if has_latin:
        return "en"
    return "unknown"
