export function findSignals(input: string, rules: { terms: string[] }[]) {
  const matches: { line: number; rule: number; excerpt: string }[] = [];
  const lines = input.slice(0, 10000).split(/\r\n?|\n/);
  for (const [i, raw] of lines.entries()) {
    const normalized = raw.toLowerCase().trim().replace(/\s+/g, " ");
    for (const [rule, {terms}] of rules.entries()) {
      if (terms.some(term => normalized.includes(term))) {
        matches.push({line: i + 1, rule, excerpt: raw.slice(0, 160)});
        if (matches.length === 20) return matches;
      }
    }
  }
  return matches;
}

export function paymentDetails(input: string): Record<string, string> | null {
  const source = input.trim();
  if (source.length > 2048 || !/^upi:\/\/pay\?/i.test(source) || source.includes("#")) return null;
  const fields: Record<string,string> = {};
  try {
    for (const pair of source.slice(10).split("&")) {
      const split = pair.indexOf("=");
      if (split <= 0) return null;
      const key = decodeURIComponent(pair.slice(0,split)).toLowerCase();
      if (!["pn","pa","am","cu","tn"].includes(key)) continue;
      const value = decodeURIComponent(pair.slice(split+1).replace(/\+/g," ")).trim();
      if (Object.hasOwn(fields,key) || !value || value.length > 160 || /[\p{Cc}\p{Cf}\uFFFD]/u.test(value)) return null;
      fields[key] = value;
    }
  } catch { return null; }
  return /^[^@\s]+@[^@\s]+$/.test(fields.pa ?? "") &&
    (!fields.am || /^\d{1,12}(?:\.\d{1,2})?$/.test(fields.am)) &&
    (!fields.cu || /^[A-Z]{3}$/.test(fields.cu)) ? fields : null;
}
