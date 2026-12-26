import secrets
import time
from dataclasses import dataclass
from threading import Lock
from typing import Literal

from app.core.config import get_settings
from app.engines.risk_engine import evaluate_message, evaluate_qr, evaluate_url
from app.schemas.analysis import AssessmentResponse, LanguageCode, RegionCode


@dataclass
class _EphemeralRecord:
    assessment_id: str
    access_token: str
    input_type: Literal["message", "url", "qr"]
    content: str
    region: RegionCode
    expires_at: float


class EphemeralAssessmentStore:
    """In-memory, TTL-bounded, token-protected store for anonymous checks."""

    def __init__(self) -> None:
        self._records: dict[str, _EphemeralRecord] = {}
        self._lock = Lock()

    def _purge_expired(self) -> None:
        now = time.monotonic()
        expired = [k for k, v in self._records.items() if v.expires_at <= now]
        for k in expired:
            del self._records[k]

    def create(
        self,
        input_type: Literal["message", "url", "qr"],
        content: str,
        language: LanguageCode,
        region: RegionCode,
    ) -> AssessmentResponse:
        settings = get_settings()
        assessment_id = secrets.token_urlsafe(12)
        access_token = secrets.token_urlsafe(24)
        expires_at = time.monotonic() + settings.ephemeral_result_ttl_seconds

        with self._lock:
            self._purge_expired()
            self._records[assessment_id] = _EphemeralRecord(
                assessment_id=assessment_id,
                access_token=access_token,
                input_type=input_type,
                content=content,
                region=region,
                expires_at=expires_at,
            )

        return self._render(assessment_id, access_token, input_type, content, language, region)

    def get(
        self,
        assessment_id: str,
        access_token: str,
        language: LanguageCode,
    ) -> AssessmentResponse | None:
        with self._lock:
            self._purge_expired()
            rec = self._records.get(assessment_id)
            if not rec or not secrets.compare_digest(rec.access_token, access_token):
                return None
            return self._render(
                rec.assessment_id,
                rec.access_token,
                rec.input_type,
                rec.content,
                language,
                rec.region,
            )

    def delete(self, assessment_id: str, access_token: str) -> bool:
        with self._lock:
            self._purge_expired()
            rec = self._records.get(assessment_id)
            if not rec or not secrets.compare_digest(rec.access_token, access_token):
                return False
            del self._records[assessment_id]
            return True

    @staticmethod
    def _render(
        assessment_id: str,
        access_token: str,
        input_type: Literal["message", "url", "qr"],
        content: str,
        language: LanguageCode,
        region: RegionCode,
    ) -> AssessmentResponse:
        if input_type == "message":
            return evaluate_message(assessment_id, access_token, content, language, region)
        if input_type == "url":
            return evaluate_url(assessment_id, access_token, content, language, region)
        return evaluate_qr(assessment_id, access_token, content, language, region)


ephemeral_store = EphemeralAssessmentStore()
