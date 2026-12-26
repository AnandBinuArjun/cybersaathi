export type DetectedLanguage = "en" | "ml" | "manglish" | "mixed" | "unknown";

const MALAYALAM_CHAR_RE = /[\u0D00-\u0D7F]/;
const LATIN_CHAR_RE = /[A-Za-z]/;
const MANGLISH_TOKENS = new Set([
  "njan", "njn", "joli", "veettil", "ethi", "kazhinju", "aarkkum", "kodukkaruthu",
  "ayakku", "ayakkuka", "ippo", "ippol", "aavum", "aakum", "ningalude", "ente",
  "panam", "paisa", "kitti", "tharum", "cheyyuka", "cheyyaruthu", "venda",
  "allenkil", "udane", "vilikkuka", "sammanam", "suhruthe", "amma",
]);
const IGNORED_LATIN = new Set(["otp", "pin", "kyc", "upi", "cvv", "sms"]);

export function detectLanguage(text: string): DetectedLanguage {
  if (!text.trim()) return "unknown";
  const hasMl = MALAYALAM_CHAR_RE.test(text);
  const hasLatin = LATIN_CHAR_RE.test(text);
  const words = text.toLowerCase().match(/[a-z]+/g) || [];
  let manglishHits = 0;
  for (const w of new Set(words)) {
    if (MANGLISH_TOKENS.has(w)) manglishHits++;
  }

  if (hasMl && hasLatin) {
    const latinWords = (text.match(/[A-Za-z]+/g) || []).filter(
      (w) => !IGNORED_LATIN.has(w.toLowerCase())
    );
    return latinWords.length > 0 ? "mixed" : "ml";
  }
  if (hasMl) return "ml";
  if (manglishHits >= 2) return "manglish";
  if (hasLatin) return "en";
  return "unknown";
}
