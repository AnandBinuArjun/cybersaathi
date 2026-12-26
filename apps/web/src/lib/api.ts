import type {
  AssessmentResponse,
  EmergencyCategory,
  EmergencyGuide,
  LanguageCode,
  RegionCode,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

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
  const res = await fetch(`${API_BASE}/analyses/message`, {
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
  const res = await fetch(`${API_BASE}/analyses/url`, {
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
  const res = await fetch(`${API_BASE}/analyses/qr`, {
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
  const res = await fetch(`${API_BASE}/analyses/${assessmentId}?language=${language}`, {
    headers: { "X-Assessment-Token": accessToken },
  });
  return handleJson<AssessmentResponse>(res);
}

export async function deleteAssessment(
  assessmentId: string,
  accessToken: string
): Promise<{ deleted: boolean }> {
  const res = await fetch(`${API_BASE}/analyses/${assessmentId}`, {
    method: "DELETE",
    headers: { "X-Assessment-Token": accessToken },
  });
  return handleJson<{ deleted: boolean }>(res);
}

export async function fetchEmergencyCategories(
  language: LanguageCode
): Promise<EmergencyCategory[]> {
  const res = await fetch(`${API_BASE}/emergency/categories?language=${language}`, {
    cache: "no-store",
  });
  const data = await handleJson<{ categories: EmergencyCategory[] }>(res);
  return data.categories;
}

export async function fetchEmergencyGuide(
  slug: string,
  region: RegionCode,
  language: LanguageCode
): Promise<EmergencyGuide> {
  const res = await fetch(
    `${API_BASE}/emergency/guides/${slug}?region=${region}&language=${language}`,
    { cache: "no-store" }
  );
  return handleJson<EmergencyGuide>(res);
}
