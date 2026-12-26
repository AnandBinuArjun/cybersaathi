export type LanguageCode = "en" | "ml";
export type RegionCode = "IN" | "GB" | "AE";

export type RiskLevel =
  | "LOW_OBSERVED_RISK"
  | "CAUTION"
  | "SUSPICIOUS"
  | "HIGH"
  | "CRITICAL"
  | "INSUFFICIENT_INFO";

export type ConfidenceLevel = "LOW" | "MODERATE" | "HIGH";

export interface Indicator {
  type: string;
  severity: "low" | "medium" | "high" | "critical";
  description: string;
}

export interface OfficialResource {
  name: string;
  contact: string;
  url: string;
  region: RegionCode;
}

export interface UrlDetails {
  normalized_url: string;
  scheme: string;
  hostname: string;
  is_punycode: boolean;
  is_ip_literal: boolean;
  is_shortener: boolean;
  ssrf_safe: boolean;
  ssrf_block_reason: string | null;
  lookalike_brand: string | null;
}

export interface QrDetails {
  payload_type: "URL" | "UPI_PAYMENT" | "WIFI" | "CONTACT" | "PHONE_OR_SMS" | "TEXT";
  preview_summary: string;
  parsed_fields: Record<string, unknown>;
  action_explanation: string;
}

export interface AssessmentResponse {
  assessment_id: string;
  access_token: string;
  input_type: "message" | "url" | "qr";
  language: LanguageCode;
  region: RegionCode;
  risk_level: RiskLevel;
  confidence: ConfidenceLevel;
  category: string;
  summary: string;
  indicators: Indicator[];
  conflicting_evidence: string[];
  missing_information: string[];
  recommended_actions: string[];
  actions_to_avoid: string[];
  official_resources: OfficialResource[];
  limitations: string[];
  redacted_preview?: string | null;
  pii_detected: string[];
  url_details?: UrlDetails | null;
  qr_details?: QrDetails | null;
  analyzed_at: string;
  engine_version: string;
  rule_version?: string;
  detected_language?: string;
  secondary_categories?: string[];
  source_availability: {
    deterministic_rules: boolean;
    url_reputation_providers: string;
    ai_explanation_provider: string;
  };
}

export interface EmergencyCategory {
  slug: string;
  urgency: "CRITICAL" | "HIGH" | "MODERATE";
  title: string;
  summary: string;
}

export interface EmergencyGuide {
  slug: string;
  urgency: string;
  title: string;
  summary: string;
  region: RegionCode;
  language: LanguageCode;
  last_verified: string;
  sections: {
    immediate_actions: string[];
    account_protection: string[];
    evidence_preservation: string[];
    official_reporting: string[];
    follow_up: string[];
    prevention: string[];
  };
  official_resources: OfficialResource[];
}
