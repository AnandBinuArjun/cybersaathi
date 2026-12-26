import re
import unicodedata

# Strip zero-width joiners/non-joiners except when needed, plus control chars
_ZERO_WIDTH_RE = re.compile(r"[\u200B\u200C\u200D\uFEFF]")
_MULTI_SPACE_RE = re.compile(r"\s+")
_SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?।\n])\s+")


def normalize_text(text: str) -> str:
    """Apply NFKC Unicode normalization and whitespace cleanup."""
    normalized = unicodedata.normalize("NFKC", text)
    normalized = _ZERO_WIDTH_RE.sub("", normalized)
    normalized = _MULTI_SPACE_RE.sub(" ", normalized).strip()
    return normalized


def split_sentences(text: str) -> list[str]:
    """Split normalized text into non-empty sentences for context-aware analysis."""
    normalized = normalize_text(text)
    if not normalized:
        return []
    parts = [p.strip() for p in _SENTENCE_SPLIT_RE.split(normalized) if p.strip()]
    return parts if parts else [normalized]
