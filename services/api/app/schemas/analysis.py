from datetime import datetime
from enum import Enum
from typing import Any, Literal
from pydantic import BaseModel, Field


LanguageCode = Literal["en", "ml"]
RegionCode = Literal["IN", "GB", "AE"]


class RiskLevel(str, Enum):
    LOW_OBSERVED_RISK = "LOW_OBSERVED_RISK"
    CAUTION = "CAUTION"
    SUSPICIOUS = "SUSPICIOUS"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"
    INSUFFICIENT_INFO = "INSUFFICIENT_INFO"


class ConfidenceLevel(str, Enum):
    LOW = "LOW"
    MODERATE = "MODERATE"
    HIGH = "HIGH"


class Indicator(BaseModel):
    type: str
    severity: Literal["low", "medium", "high", "critical"]
    description: str


class OfficialResource(BaseModel):
    name: str
    contact: str
    url: str
    region: RegionCode


class SourceAvailability(BaseModel):
    deterministic_rules: bool = True
    url_reputation_providers: str = "UNAVAILABLE_LOCAL_HEURISTICS_ONLY"
    ai_explanation_provider: str = "UNAVAILABLE_DETERMINISTIC_TEMPLATE"


class MessageAnalysisRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=10000)
    language: LanguageCode = "en"
    region: RegionCode = "IN"
    context: str | None = Field(default=None, max_length=200)


class UrlAnalysisRequest(BaseModel):
    url: str = Field(..., min_length=4, max_length=2048)
    language: LanguageCode = "en"
    region: RegionCode = "IN"


class QrAnalysisRequest(BaseModel):
    payload: str = Field(..., min_length=1, max_length=4096)
    language: LanguageCode = "en"
    region: RegionCode = "IN"


class UrlDetails(BaseModel):
    normalized_url: str
    scheme: str
    hostname: str
    is_punycode: bool
    is_ip_literal: bool
    is_shortener: bool
    ssrf_safe: bool
    ssrf_block_reason: str | None = None
    lookalike_brand: str | None = None


class QrDetails(BaseModel):
    payload_type: Literal["URL", "UPI_PAYMENT", "WIFI", "CONTACT", "PHONE_OR_SMS", "TEXT"]
    preview_summary: str
    parsed_fields: dict[str, Any] = Field(default_factory=dict)
    action_explanation: str


class AssessmentResponse(BaseModel):
    assessment_id: str
    access_token: str
    input_type: Literal["message", "url", "qr"]
    language: LanguageCode
    detected_language: str = "en"
    region: RegionCode
    risk_level: RiskLevel
    confidence: ConfidenceLevel
    category: str
    secondary_categories: list[str] = Field(default_factory=list)
    summary: str
    indicators: list[Indicator] = Field(default_factory=list)
    conflicting_evidence: list[str] = Field(default_factory=list)
    missing_information: list[str] = Field(default_factory=list)
    recommended_actions: list[str] = Field(default_factory=list)
    actions_to_avoid: list[str] = Field(default_factory=list)
    official_resources: list[OfficialResource] = Field(default_factory=list)
    limitations: list[str] = Field(default_factory=list)
    redacted_preview: str | None = None
    pii_detected: list[str] = Field(default_factory=list)
    url_details: UrlDetails | None = None
    qr_details: QrDetails | None = None
    analyzed_at: datetime
    engine_version: str
    rule_version: str = "2.0.0"
    source_availability: SourceAvailability
