from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.auth import get_authenticated_user_id
from app.db.models import (
    AuditLog,
    PrivacyRequest,
    Profile,
    SavedAssessment,
    UserSecurityProgress,
)
from app.db.session import get_db

user_router = APIRouter(prefix="/api/v1", tags=["user"])


class SaveHistoryRequest(BaseModel):
    input_type: str
    risk_level: str
    confidence: str
    category: str
    redacted_preview: str | None = None
    summary_en: str


class SecurityCheckSubmission(BaseModel):
    checks: dict[str, str] = Field(default_factory=dict)  # check_key -> completed|recommended|unknown


@user_router.get("/history")
def list_history(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    q = db.query(SavedAssessment).filter(SavedAssessment.user_id == user_id)
    total = q.count()
    items = (
        q.order_by(SavedAssessment.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return {
        "total": total,
        "page": page,
        "items": [
            {
                "id": i.id,
                "input_type": i.input_type,
                "risk_level": i.risk_level,
                "confidence": i.confidence,
                "category": i.category,
                "redacted_preview": i.redacted_preview,
                "summary_en": i.summary_en,
                "resolved": i.resolved,
                "created_at": i.created_at.isoformat(),
            }
            for i in items
        ],
    }


@user_router.post("/history", status_code=status.HTTP_201_CREATED)
def save_history_item(
    payload: SaveHistoryRequest,
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    record = SavedAssessment(
        user_id=user_id,
        input_type=payload.input_type,
        risk_level=payload.risk_level,
        confidence=payload.confidence,
        category=payload.category,
        redacted_preview=payload.redacted_preview,
        summary_en=payload.summary_en,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return {"id": record.id, "saved": True}


@user_router.delete("/history/{item_id}")
def delete_history_item(
    item_id: str,
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    record = (
        db.query(SavedAssessment)
        .filter(SavedAssessment.id == item_id, SavedAssessment.user_id == user_id)
        .first()
    )
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saved assessment not found.")
    db.delete(record)
    db.commit()
    return {"deleted": True}


@user_router.delete("/history")
def delete_all_history(
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    deleted_count = db.query(SavedAssessment).filter(SavedAssessment.user_id == user_id).delete()
    db.commit()
    return {"deleted_count": deleted_count}


@user_router.get("/security/assessment")
def get_security_assessment(
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    rows = db.query(UserSecurityProgress).filter(UserSecurityProgress.user_id == user_id).all()
    return {
        "self_reported": True,
        "checks": [
            {
                "check_key": r.check_key,
                "status": r.status,
                "self_reported": r.self_reported,
                "updated_at": r.updated_at.isoformat(),
            }
            for r in rows
        ],
    }


@user_router.post("/security/assessment")
def save_security_assessment(
    payload: SecurityCheckSubmission,
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    for key, val in payload.checks.items():
        if val not in {"completed", "recommended", "unknown"}:
            continue
        existing = (
            db.query(UserSecurityProgress)
            .filter(UserSecurityProgress.user_id == user_id, UserSecurityProgress.check_key == key)
            .first()
        )
        if existing:
            existing.status = val
        else:
            db.add(UserSecurityProgress(user_id=user_id, check_key=key, status=val, self_reported=True))
    db.commit()
    return {"updated": True}


@user_router.post("/privacy/export")
def export_user_data(
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    profile = db.query(Profile).filter(Profile.auth_user_id == user_id).first()
    history = db.query(SavedAssessment).filter(SavedAssessment.user_id == user_id).all()
    db.add(PrivacyRequest(user_id=user_id, request_type="export"))
    db.add(AuditLog(actor_id=user_id, action="PRIVACY_EXPORT"))
    db.commit()
    return {
        "profile": {"preferred_language": profile.preferred_language, "preferred_region": profile.preferred_region} if profile else None,
        "saved_assessments_count": len(history),
    }


@user_router.post("/privacy/delete")
def delete_user_account_data(
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    db.query(SavedAssessment).filter(SavedAssessment.user_id == user_id).delete()
    db.query(UserSecurityProgress).filter(UserSecurityProgress.user_id == user_id).delete()
    db.query(Profile).filter(Profile.auth_user_id == user_id).delete()
    db.add(PrivacyRequest(user_id=user_id, request_type="delete"))
    db.add(AuditLog(actor_id=user_id, action="PRIVACY_DELETE"))
    db.commit()
    return {"deleted": True}
