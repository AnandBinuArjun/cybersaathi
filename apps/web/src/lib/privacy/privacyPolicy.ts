import { DEFAULT_PROCESSING_MODE, MODE_CAPABILITIES, type ProcessingMode } from "./processingModes";

export type PrivacyAction =
  | "LOCAL_ANALYSIS"
  | "EXTERNAL_REPUTATION"
  | "CLOUD_AI"
  | "CLOUD_SYNC"
  | "REMOTE_OCR";

const STORAGE_KEY = "cs_processing_mode";

export function isLocalOnlyBuild(): boolean {
  const accountBackend = process.env.NEXT_PUBLIC_ACCOUNT_BACKEND === "supabase"
    && process.env.NEXT_PUBLIC_LOCAL_ONLY !== "1";
  return process.env.NEXT_PUBLIC_LOCAL_ONLY === "1"
    || (!process.env.NEXT_PUBLIC_API_URL && !accountBackend);
}

export function readProcessingMode(): ProcessingMode {
  if (isLocalOnlyBuild() || typeof window === "undefined") return DEFAULT_PROCESSING_MODE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (process.env.NEXT_PUBLIC_ACCOUNT_BACKEND === "supabase" && raw === "CLOUD_ASSISTED") return "PRIVATE";
    if (raw === "PRIVATE" || raw === "BALANCED" || raw === "CLOUD_ASSISTED") {
      return raw;
    }
  } catch {
    // Default to most restrictive policy on storage failure
  }
  return DEFAULT_PROCESSING_MODE;
}

export function writeProcessingMode(mode: ProcessingMode): void {
  if (typeof window === "undefined" || isLocalOnlyBuild()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
    window.localStorage.setItem("cs_private_mode", String(mode === "PRIVATE"));
  } catch {
    // Ignore storage failures
  }
}

export function isActionPermitted(mode: ProcessingMode, action: PrivacyAction): boolean {
  if (isLocalOnlyBuild()) return action === "LOCAL_ANALYSIS";
  if (process.env.NEXT_PUBLIC_ACCOUNT_BACKEND === "supabase")
    return action === "LOCAL_ANALYSIS" || (action === "CLOUD_SYNC" && mode === "BALANCED");
  const caps = MODE_CAPABILITIES[mode] || MODE_CAPABILITIES.PRIVATE;
  switch (action) {
    case "LOCAL_ANALYSIS":
      return caps.localAnalysis;
    case "EXTERNAL_REPUTATION":
      return caps.externalReputationLookup;
    case "CLOUD_AI":
      return caps.cloudAiAssistance;
    case "CLOUD_SYNC":
      return caps.cloudSync;
    case "REMOTE_OCR":
      return false; // Remote OCR disabled by default; local-only OCR or manual entry
    default:
      return false;
  }
}

export function assertActionPermitted(mode: ProcessingMode, action: PrivacyAction): void {
  if (!isActionPermitted(mode, action)) {
    throw new Error(`Action '${action}' is blocked under '${mode}' processing mode.`);
  }
}
