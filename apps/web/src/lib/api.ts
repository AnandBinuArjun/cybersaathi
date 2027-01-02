import { assertActionPermitted, isHostedAccountBackendConfigured, isLocalOnlyBuild } from "@/lib/privacy/privacyPolicy";
import type { ProcessingMode } from "@/lib/privacy/processingModes";
import type {
  AssessmentResponse,
  EmergencyCategory,
  EmergencyGuide,
  LanguageCode,
  RegionCode,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL;

async function apiFetch(url: string, options: RequestInit) {
  if (!API_BASE || isLocalOnlyBuild() || isHostedAccountBackendConfigured()) throw new Error("Online service is not configured for this build");
  const origin = typeof window === "undefined" ? "https://localhost" : window.location.origin;
  const target = new URL(url, origin);
  if (target.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(target.hostname)) throw new Error("HTTPS required");
  return fetch(url, options);
}

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function analyzeMessage(
  text: string,
  language: LanguageCode,
  region: RegionCode
): Promise<AssessmentResponse> {
  const res = await apiFetch(`${API_BASE}/analyses/message`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, language, region }),
  });
  return handleJson<AssessmentResponse>(res);
}

export async function analyzeUrl(
  url: string,
  language: LanguageCode,
  region: RegionCode
): Promise<AssessmentResponse> {
  const res = await apiFetch(`${API_BASE}/analyses/url`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, language, region }),
  });
  return handleJson<AssessmentResponse>(res);
}

export async function analyzeQr(
  payload: string,
  language: LanguageCode,
  region: RegionCode
): Promise<AssessmentResponse> {
  const res = await apiFetch(`${API_BASE}/analyses/qr`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ payload, language, region }),
  });
  return handleJson<AssessmentResponse>(res);
}

export async function fetchAssessment(
  assessmentId: string,
  accessToken: string,
  language: LanguageCode
): Promise<AssessmentResponse> {
  const res = await apiFetch(`${API_BASE}/analyses/${assessmentId}?language=${language}`, {
    headers: { "X-Assessment-Token": accessToken },
  });
  return handleJson<AssessmentResponse>(res);
}

export async function deleteAssessment(
  assessmentId: string,
  accessToken: string
): Promise<{ deleted: boolean }> {
  const res = await apiFetch(`${API_BASE}/analyses/${assessmentId}`, {
    method: "DELETE",
    headers: { "X-Assessment-Token": accessToken },
  });
  return handleJson<{ deleted: boolean }>(res);
}

export async function fetchEmergencyCategories(
  language: LanguageCode
): Promise<EmergencyCategory[]> {
  const { default: data } = await import("./guides.json");
  return data.languages[language].map(({ slug, title, summary, urgency }) => ({
    slug, title, summary, urgency: urgency as EmergencyCategory["urgency"],
  }));
}

export async function fetchEmergencyGuide(
  slug: string,
  region: RegionCode,
  language: LanguageCode
): Promise<EmergencyGuide> {
  const { default: data } = await import("./guides.json");
  const category = data.languages[language].find(item => item.slug === slug);
  if (!category) throw new Error("Unknown guide");
  const { checklists, ...details } = category;
  return { ...details, language, region, sections: data.sections[checklists[region]],
    official_resources: data.contacts[region] as EmergencyGuide["official_resources"] };
}

export async function extractOcrText(file: File): Promise<{
  available: boolean;
  provider: string;
  extracted_text: string;
  limitations: string[];
}> {
  const form = new FormData();
  form.append("file", file);
  const res = await apiFetch(`${API_BASE}/ocr/extract`, { method: "POST", body: form });
  return handleJson(res);
}

export async function analyzeImageText(
  extractedText: string,
  language: LanguageCode,
  region: RegionCode
): Promise<AssessmentResponse> {
  const form = new FormData();
  form.append("extracted_text", extractedText);
  form.append("language", language);
  form.append("region", region);
  const res = await apiFetch(`${API_BASE}/analyses/image`, { method: "POST", body: form });
  return handleJson<AssessmentResponse>(res);
}

export async function sendAssistantMessage(
  message: string,
  mode: "quick_answer" | "explain_simply" | "step_by_step" | "technical",
  language: LanguageCode,
  region: RegionCode,
  conversationId?: string,
  privacyMode: ProcessingMode = "PRIVATE"
): Promise<{
  conversation_id: string;
  reply: string;
  provider: string;
  pii_redacted: boolean;
  citations: { id: string; title: string; organisation: string; official_url: string; verified_at: string }[];
}> {
  assertActionPermitted(privacyMode, "CLOUD_AI");
  const res = await apiFetch(`${API_BASE}/assistant/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, mode, language, region, conversation_id: conversationId }),
  });
  return handleJson(res);
}

export async function checkExternalUrlReputation(
  url: string,
  language: LanguageCode,
  region: RegionCode,
  privacyMode: ProcessingMode
): Promise<{
  queried_url: string;
  providers: {
    provider: string;
    state: string;
    detail: string;
    threat_type: string | null;
    checked_at: string;
  }[];
  disclaimer: string;
}> {
  assertActionPermitted(privacyMode, "EXTERNAL_REPUTATION");
  const res = await apiFetch(`${API_BASE}/reputation/url`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, language, region }),
  });
  return handleJson(res);
}
