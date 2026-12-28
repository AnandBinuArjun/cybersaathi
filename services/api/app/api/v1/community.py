"""Monthly counts from opt-in fixed categories, separate from private scans."""
from datetime import datetime, timezone
import hmac
import os
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict
from sqlalchemy import Column, String, func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.auth import get_authenticated_user_id
from app.db.session import Base, get_db

router = APIRouter(prefix="/api/v1", tags=["community"])


class Contribution(Base):
    __tablename__ = "community_contributions"
    month = Column(String(7), primary_key=True)
    category = Column(String(20), primary_key=True)
    contributor = Column(String(64), primary_key=True)


class Report(BaseModel):
    model_config = ConfigDict(extra="forbid")
    category: Literal["banking", "jobs", "impersonation", "investments", "delivery"]


def current_month():
    return datetime.now(timezone.utc).strftime("%Y-%m")


@router.post("/community")
def contribute(report: Report, user_id: str = Depends(get_authenticated_user_id), db: Session = Depends(get_db)):
    key = os.environ.get("COMMUNITY_DEDUP_SECRET", "")
    if len(key) < 32:
        raise HTTPException(503, "Community reporting is not configured")
    month = current_month()
    identity = f"{month}/{report.category}/{user_id}".encode()
    tag = hmac.digest(key.encode(), identity, "sha256").hex()
    db.query(Contribution).filter(Contribution.month < month).delete(synchronize_session=False)
    db.add(Contribution(month=month, category=report.category, contributor=tag))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        if not db.get(Contribution, (month, report.category, tag)):
            raise
    return {"accepted": True}


@router.get("/community")
def counts(db: Session = Depends(get_db)):
    month = current_month()
    total = func.count(Contribution.contributor)
    groups = (db.query(Contribution.category, total)
              .filter(Contribution.month == month).group_by(Contribution.category)
              .having(total >= 5).order_by(Contribution.category).all())
    return {"month": month, "items": [{"category": category, "count": count} for category, count in groups]}
