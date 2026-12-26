from fastapi import APIRouter, Header, HTTPException, Query, Request, status

from app.core.config import get_settings
from app.core.security import SlidingWindowRateLimiter
from app.schemas.analysis import (
    AssessmentResponse,
    LanguageCode,
    MessageAnalysisRequest,
    QrAnalysisRequest,
    RegionCode,
    UrlAnalysisRequest,
)
from app.services.emergency import get_emergency_categories, get_emergency_guide
from app.services.ephemeral_store import ephemeral_store

router = APIRouter(prefix="/api/v1", tags=["v1"])
_settings = get_settings()
_rate_limiter = SlidingWindowRateLimiter(max_requests=_settings.anonymous_rate_limit_per_minute, window_seconds=60)


def _enforce_rate_limit(request: Request) -> None:
    client_ip = request.client.host if request.client else "unknown"
    if not _rate_limiter.allow(client_ip):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded. Please wait a minute before submitting another check.",
        )


@router.get("/health")
def health_check() -> dict:
    return {
        "status": "ok",
        "service": _settings.app_name,
        "engine_version": _settings.engine_version,
        "providers": {
            "deterministic_rules": True,
            "google_web_risk": bool(_settings.google_web_risk_api_key),
            "virustotal": bool(_settings.virustotal_api_key),
            "urlhaus": _settings.urlhaus_enabled,
            "rdap": _settings.rdap_enabled,
            "ai_provider": _settings.ai_provider,
        },
    }


@router.post("/analyses/message", response_model=AssessmentResponse, status_code=status.HTTP_201_CREATED)
def analyze_message(payload: MessageAnalysisRequest, request: Request) -> AssessmentResponse:
    _enforce_rate_limit(request)
    if not payload.text.strip():
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Message text cannot be empty.")
    return ephemeral_store.create("message", payload.text, payload.language, payload.region)


@router.post("/analyses/url", response_model=AssessmentResponse, status_code=status.HTTP_201_CREATED)
def analyze_url(payload: UrlAnalysisRequest, request: Request) -> AssessmentResponse:
    _enforce_rate_limit(request)
    if not payload.url.strip():
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="URL cannot be empty.")
    return ephemeral_store.create("url", payload.url, payload.language, payload.region)


@router.post("/analyses/qr", response_model=AssessmentResponse, status_code=status.HTTP_201_CREATED)
def analyze_qr(payload: QrAnalysisRequest, request: Request) -> AssessmentResponse:
    _enforce_rate_limit(request)
    if not payload.payload.strip():
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="QR payload cannot be empty.")
    return ephemeral_store.create("qr", payload.payload, payload.language, payload.region)


@router.get("/analyses/{assessment_id}", response_model=AssessmentResponse)
def get_analysis(
    assessment_id: str,
    language: LanguageCode = Query(default="en"),
    x_assessment_token: str | None = Header(default=None),
) -> AssessmentResponse:
    if not x_assessment_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing assessment access token.")
    result = ephemeral_store.get(assessment_id, x_assessment_token, language)
    if not result:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found or expired.")
    return result


@router.delete("/analyses/{assessment_id}")
def delete_analysis(
    assessment_id: str,
    x_assessment_token: str | None = Header(default=None),
) -> dict:
    if not x_assessment_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing assessment access token.")
    deleted = ephemeral_store.delete(assessment_id, x_assessment_token)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found or already deleted.")
    return {"deleted": True, "assessment_id": assessment_id}


@router.get("/emergency/categories")
def list_emergency_categories(language: LanguageCode = Query(default="en")) -> dict:
    return {"categories": get_emergency_categories(language)}


@router.get("/emergency/guides/{category}")
def get_emergency_guide_endpoint(
    category: str,
    region: RegionCode = Query(default="IN"),
    language: LanguageCode = Query(default="en"),
) -> dict:
    guide = get_emergency_guide(category, region, language)
    if not guide:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Emergency category not found.")
    return guide
