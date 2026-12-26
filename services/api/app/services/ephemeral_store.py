import secrets
import time
from dataclasses import dataclass
from datetime import datetime
from threading import Lock, Timer
from typing import Literal

from app.core.config import get_settings
from app.engines.risk_engine import (
    COUNTER_EVIDENCE_TRANSLATIONS,
    RULE_TRANSLATIONS,
    build_actions,
    build_limitations,
    build_summary,
    evaluate_message,
    evaluate_qr,
    evaluate_url,
)
from app.schemas.analysis import (
    AssessmentResponse,
    ConfidenceLevel,
    Indicator,
    LanguageCode,
    QrDetails,
    RegionCode,
    RiskLevel,
    SourceAvailability,
    UrlDetails,
)
from app.services.emergency import get_official_resources


@dataclass
class _EphemeralRecord:
    """Stores ONLY redacted, language-independent assessment metadata — never raw user messages."""

    assessment_id: str
    access_token: str
    input_type: Literal["message", "url", "qr"]
    region: RegionCode
    risk_level: RiskLevel
    confidence: ConfidenceLevel
    category: str
    secondary_categories: list[str]
    detected_language: str
    indicator_codes: list[tuple[str, str, str]]  # (type, severity, fallback_en_desc)
    conflicting_evidence_count: int
    missing_information_en: list[str]
    redacted_preview: str | None
    pii_detected: list[str]
    url_details: UrlDetails | None
    qr_details: QrDetails | None
    analyzed_at: datetime
    engine_version: str
    rule_version: str
    source_availability: SourceAvailability
    expires_at: float


class EphemeralAssessmentStore:
    """In-memory, TTL-bounded, token-protected store that never retains raw anonymous submissions."""

    def __init__(self, auto_sweep: bool = True) -> None:
        self._records: dict[str, _EphemeralRecord] = {}
        self._lock = Lock()
        self._auto_sweep = auto_sweep
        if auto_sweep:
            self._schedule_sweep()

    def _schedule_sweep(self) -> None:
        timer = Timer(60.0, self._sweep_loop)
        timer.daemon = True
        timer.start()

    def _sweep_loop(self) -> None:
        with self._lock:
            self.purge_expired()
        if self._auto_sweep:
            self._schedule_sweep()

    def purge_expired(self) -> int:
        now = time.monotonic()
        expired = [k for k, v in self._records.items() if v.expires_at <= now]
        for k in expired:
            del self._records[k]
        return len(expired)

    def create(
        self,
        input_type: Literal["message", "url", "qr"],
        content: str,
        language: LanguageCode,
        region: RegionCode,
        ttl_seconds: int | None = None,
    ) -> AssessmentResponse:
        settings = get_settings()
        assessment_id = secrets.token_urlsafe(12)
        access_token = secrets.token_urlsafe(24)

        if input_type == "message":
            response = evaluate_message(assessment_id, access_token, content, language, region)
        elif input_type == "url":
            response = evaluate_url(assessment_id, access_token, content, language, region)
        else:
            response = evaluate_qr(assessment_id, access_token, content, language, region)

        ttl = ttl_seconds if ttl_seconds is not None else settings.ephemeral_result_ttl_seconds
        record = _EphemeralRecord(
            assessment_id=assessment_id,
            access_token=access_token,
            input_type=input_type,
            region=region,
            risk_level=response.risk_level,
            confidence=response.confidence,
            category=response.category,
            secondary_categories=response.secondary_categories,
            detected_language=response.detected_language,
            indicator_codes=[(i.type, i.severity, i.description) for i in response.indicators],
            conflicting_evidence_count=len(response.conflicting_evidence),
            missing_information_en=response.missing_information,
            redacted_preview=response.redacted_preview,
            pii_detected=response.pii_detected,
            url_details=response.url_details,
            qr_details=response.qr_details,
            analyzed_at=response.analyzed_at,
            engine_version=response.engine_version,
            rule_version=response.rule_version,
            source_availability=response.source_availability,
            expires_at=time.monotonic() + ttl,
        )

        with self._lock:
            self.purge_expired()
            self._records[assessment_id] = record

        return response

    def get(
        self,
        assessment_id: str,
        access_token: str,
        language: LanguageCode,
    ) -> AssessmentResponse | None:
        with self._lock:
            self.purge_expired()
            rec = self._records.get(assessment_id)
            if not rec or not secrets.compare_digest(rec.access_token, access_token):
                return None

        indicators: list[Indicator] = []
        for code, sev, fallback in rec.indicator_codes:
            desc = RULE_TRANSLATIONS.get(code, {}).get(language, fallback)
            indicators.append(Indicator(type=code, severity=sev, description=desc))  # type: ignore[arg-type]

        recommended, avoid = build_actions(rec.risk_level, language)
        conflicting = (
            [COUNTER_EVIDENCE_TRANSLATIONS["PROTECTIVE_ADVICE"][language]]
            if rec.conflicting_evidence_count > 0
            else []
        )

        return AssessmentResponse(
            assessment_id=rec.assessment_id,
            access_token=rec.access_token,
            input_type=rec.input_type,
            language=language,
            detected_language=rec.detected_language,
            region=rec.region,
            risk_level=rec.risk_level,
            confidence=rec.confidence,
            category=rec.category,
            secondary_categories=rec.secondary_categories,
            summary=build_summary(rec.risk_level, language),
            indicators=indicators,
            conflicting_evidence=conflicting,
            missing_information=rec.missing_information_en,
            recommended_actions=recommended,
            actions_to_avoid=avoid,
            official_resources=get_official_resources(rec.region),
            limitations=build_limitations(language),
            redacted_preview=rec.redacted_preview,
            pii_detected=rec.pii_detected,
            url_details=rec.url_details,
            qr_details=rec.qr_details,
            analyzed_at=rec.analyzed_at,
            engine_version=rec.engine_version,
            rule_version=rec.rule_version,
            source_availability=rec.source_availability,
        )

    def delete(self, assessment_id: str, access_token: str) -> bool:
        with self._lock:
            self.purge_expired()
            rec = self._records.get(assessment_id)
            if not rec or not secrets.compare_digest(rec.access_token, access_token):
                return False
            del self._records[assessment_id]
            return True


ephemeral_store = EphemeralAssessmentStore()
