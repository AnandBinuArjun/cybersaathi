const shorteners = new Set(["bit.ly","t.co","tinyurl.com","is.gd","rb.gy"]);
export function address(raw) {
  let url;
  try { url = new URL(raw); } catch { return null; }
  if (!["http:","https:"].includes(url.protocol)) return null;
  const host = url.hostname.toLowerCase().replace(/\.$/,"");
  const signals = [url.protocol === "http:", /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.startsWith("["),
    host.split(".").some(s=>s.startsWith("xn--")), Boolean(url.username || url.password),
    shorteners.has(host), !!url.port];
  return {host, flags:signals.flatMap((hit,i)=>hit?[i]:[])};
}
export function review(text,rules) {
  const normalized = text.slice(0,10000).toLowerCase().replace(/\s+/g," ");
  return rules.filter(r=>r.terms.some(term=>normalized.includes(term))).map(r=>r.label);
}
