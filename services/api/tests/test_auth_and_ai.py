import os
from datetime import datetime, timedelta, timezone

import jwt
import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.api.v1.user_routes import delete_history_item, list_history, save_history_item, SaveHistoryRequest
from app.core.auth import get_authenticated_user_id
from app.core.config import get_settings
from app.db.models import Base
from app.services.assistant import generate_assistant_reply


def test_auth_fails_honestly_when_unconfigured(monkeypatch):
    monkeypatch.setenv("SUPABASE_JWT_SECRET", "")
    monkeypatch.setenv("SUPABASE_JWKS_URL", "")
    get_settings.cache_clear()
    with pytest.raises(HTTPException) as exc:
        get_authenticated_user_id("Bearer fake")
    assert exc.value.status_code == 503


def test_jwt_verification_and_cross_account_isolation(monkeypatch):
    secret = "test-jwt-secret-minimum-32-bytes-long"
    monkeypatch.setenv("SUPABASE_JWT_SECRET", secret)
    get_settings.cache_clear()

    tok_a = jwt.encode(
        {"sub": "user-a", "aud": "authenticated", "exp": datetime.now(timezone.utc) + timedelta(minutes=5)},
        secret,
        algorithm="HS256",
    )
    tok_b = jwt.encode(
        {"sub": "user-b", "aud": "authenticated", "exp": datetime.now(timezone.utc) + timedelta(minutes=5)},
        secret,
        algorithm="HS256",
    )
    assert get_authenticated_user_id(f"Bearer {tok_a}") == "user-a"
    assert get_authenticated_user_id(f"Bearer {tok_b}") == "user-b"

    # In-memory SQLite DB to test ownership isolation
    engine = create_engine("sqlite:///:memory:", future=True)
    Base.metadata.create_all(engine)
    Session = sessionmaker(bind=engine)
    db = Session()

    saved = save_history_item(
        SaveHistoryRequest(
            input_type="message",
            risk_level="HIGH",
            confidence="MODERATE",
            category="RECRUITMENT_FRAUD",
            redacted_preview="Pay registration fee",
            summary_en="High risk",
        ),
        user_id="user-a",
        db=db,
    )
    assert saved["saved"] is True

    # User A sees 1 item; User B sees 0 items and cannot delete User A's item
    assert list_history(page=1, page_size=20, user_id="user-a", db=db)["total"] == 1
    assert list_history(page=1, page_size=20, user_id="user-b", db=db)["total"] == 0
    with pytest.raises(HTTPException) as exc:
        delete_history_item(saved["id"], user_id="user-b", db=db)
    assert exc.value.status_code == 404
    db.close()


def test_saathi_ai_fallback_redacts_pii_and_cites_kb():
    res = generate_assistant_reply(
        "Someone sent a UPI QR for refund and asked my OTP 123456",
        mode="step_by_step",
        language="en",
        country="IN",
    )
    assert res["provider"] == "deterministic_fallback"
    assert res["pii_redacted"] is True
    assert "123456" not in res["reply"]
    assert len(res["citations"]) >= 1
