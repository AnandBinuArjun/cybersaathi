const ZERO_WIDTH_RE = /[\u200B\u200C\u200D\uFEFF]/g;
const MULTI_SPACE_RE = /\s+/g;
const SENTENCE_SPLIT_RE = /(?<=[.!?।\n])\s+/;

export function normalizeText(text: string): string {
  return text
    .normalize("NFKC")
    .replace(ZERO_WIDTH_RE, "")
    .replace(MULTI_SPACE_RE, " ")
    .trim();
}

export function splitSentences(text: string): string[] {
  const normalized = normalizeText(text);
  if (!normalized) return [];
  const parts = normalized
    .split(SENTENCE_SPLIT_RE)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [normalized];
}
