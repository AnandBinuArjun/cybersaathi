import { evaluateMessageLocal, evaluateUrlLocal } from "../src/lib/localEngine/riskEngine";
import type messages from "../messages/en.json";

declare const OFFLINE_COPY: Record<"en" | "ml", typeof messages.offline & { results: typeof messages.results }>;
const byId = (id: string) => document.getElementById(id)!;
const input = document.querySelector("textarea")!;
const result = document.querySelector("section")!;
const language = byId("language") as HTMLSelectElement;
const mode = byId("mode") as HTMLSelectElement;
const locale = () => language.value === "ml" ? "ml" : "en";
function reset() {
  input.value = "";
  result.textContent = "";
}
function render() {
  const copy = OFFLINE_COPY[locale()];
  document.documentElement.lang = locale();
  for (const id of ["title", "scope", "message", "url", "check", "clear", "help"] as const) {
    byId(id).textContent = copy[id];
  }
  input.setAttribute("aria-labelledby", mode.value);
  result.textContent = "";
}
language.onchange = render;
mode.onchange = render;
input.oninput = () => { result.textContent = ""; };
byId("clear").onclick = reset;
window.addEventListener("pagehide", reset);
byId("check").onclick = () => {
  const text = input.value.trim();
  if (!text) return reset();
  const copy = OFFLINE_COPY[locale()];
  try {
    const evaluate = mode.value === "url" ? evaluateUrlLocal : evaluateMessageLocal;
    const report = evaluate(text, locale(), "IN");
    const labels = copy.results;
    result.textContent = [labels.riskLevels[report.risk_level],
      labels.confidenceLabel + " · " + labels.confidenceLevels[report.confidence],
      report.summary, ...report.limitations].join("\n\n");
  } catch {
    result.textContent = copy.error;
  }
};
render();
