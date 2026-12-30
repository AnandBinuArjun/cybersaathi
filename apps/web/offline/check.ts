import { evaluateMessageLocal, evaluateUrlLocal } from "../src/lib/localEngine/riskEngine";
import guides from "../src/lib/guides.json";
import type messages from "../messages/en.json";

declare const OFFLINE_COPY: Record<"en" | "ml", typeof messages.offline & { results: typeof messages.results; emergency: typeof messages.emergency }>;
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
const region = byId("region") as HTMLSelectElement;
const category = byId("category") as HTMLSelectElement;
const country = () => region.value === "GB" ? "GB" : region.value === "AE" ? "AE" : "IN";

function showSteps() {
  const copy = OFFLINE_COPY[locale()].emergency;
  const current = guides.languages[locale()][category.selectedIndex];
  const steps = guides.sections[current.checklists[country()]];
  byId("steps").textContent = [
    current.summary,
    ...Object.entries(steps).map(([key, items]) =>
      [copy.sections[key as keyof typeof copy.sections], ...items.map(item => "• " + item)].join("\n")),
    copy.officialContacts,
    ...guides.contacts[country()].map(resource => [resource.name, resource.contact, resource.url].join("\n")),
  ].join("\n\n");
}
region.onchange = () => { result.textContent = ""; showSteps(); };
category.onchange = showSteps;

function render() {
  const copy = OFFLINE_COPY[locale()];
  byId("guideTitle").textContent = copy.emergency.backToAll;
  byId("regionName").textContent = copy.emergency.selectRegion;
  const selected = category.value;
  category.replaceChildren(...guides.languages[locale()].map(c =>
    new Option(c.title, c.slug, false, c.slug === selected)));
  showSteps();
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
    const report = evaluate(text, locale(), country());
    const labels = copy.results;
    result.textContent = [labels.riskLevels[report.risk_level],
      labels.confidenceLabel + " · " + labels.confidenceLevels[report.confidence],
      report.summary, ...report.limitations].join("\n\n");
  } catch {
    result.textContent = copy.error;
  }
};
render();
