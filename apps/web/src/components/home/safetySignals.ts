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
