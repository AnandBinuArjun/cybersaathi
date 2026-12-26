from datetime import datetime, timezone
from fastapi import APIRouter, Depends, Header, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.auth import get_authenticated_user_id
from app.db.session import get_db
from app.db.zk_models import (
    DeviceRevocation,
    EncryptedAssessment,
    EncryptedKeyEnvelope,
    SynchronisationEvent,
    UserDevice,
)

zk_router = APIRouter(prefix="/api/v1", tags=["zero-knowledge-vault"])

MAX_CIPHERTEXT_CHARS = 262_144  # 256 KB per encrypted assessment object
MAX_SYNC_BATCH = 200


class VaultObjectCreate(BaseModel):
    client_object_id: str | None = Field(default=None, max_length=64)
    encrypted_payload: str = Field(..., min_length=16, max_length=MAX_CIPHERTEXT_CHARS)
    iv_b64: str = Field(..., min_length=8, max_length=64)
    aad_b64: str = Field(..., min_length=4, max_length=128)
    encryption_format_version: str = Field(default="v1", max_length=16)
    expected_sync_version: int | None = Field(default=None, ge=1)


class DeviceEnrolRequest(BaseModel):
    device_name: str = Field(..., min_length=1, max_length=120)
    platform: str = Field(..., pattern="^(web|android)$")
    public_key_b64: str | None = Field(default=None, max_length=2048)


class KeyEnvelopeCreate(BaseModel):
    device_id: str | None = Field(default=None, max_length=36)
    wrapped_key_b64: str = Field(..., min_length=16, max_length=4096)
    salt_b64: str = Field(..., min_length=8, max_length=64)
    format_version: str = Field(default="v1", max_length=16)


def _verify_device_not_revoked(db: Session, user_id: str, device_id: str | None) -> None:
    if not device_id:
        return
    dev = (
        db.query(UserDevice)
        .filter(UserDevice.id == device_id, UserDevice.owner_id == user_id)
        .first()
    )
    if not dev or dev.revoked_at is not None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Device has been revoked or is not authorised.",
        )


def _upsert_vault_object(db: Session, user_id: str, payload: VaultObjectCreate) -> EncryptedAssessment:
    if payload.client_object_id:
        existing = (
            db.query(EncryptedAssessment)
            .filter(
                EncryptedAssessment.owner_id == user_id,
                EncryptedAssessment.client_object_id == payload.client_object_id,
            )
            .first()
        )
        if existing:
            if existing.deleted:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Object was previously deleted (tombstone).",
                )
            if (
                payload.expected_sync_version is not None
                and existing.sync_version != payload.expected_sync_version
            ):
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Sync version conflict.",
                )
            # Idempotent update if payload changed; no duplicate created
            if existing.encrypted_payload != payload.encrypted_payload:
                existing.encrypted_payload = payload.encrypted_payload
                existing.iv_b64 = payload.iv_b64
                existing.aad_b64 = payload.aad_b64
                existing.ciphertext_size_bytes = len(payload.encrypted_payload)
                existing.sync_version += 1
            return existing

    rec = EncryptedAssessment(
        owner_id=user_id,
        client_object_id=payload.client_object_id,
        encrypted_payload=payload.encrypted_payload,
        iv_b64=payload.iv_b64,
        aad_b64=payload.aad_b64,
        encryption_format_version=payload.encryption_format_version,
        ciphertext_size_bytes=len(payload.encrypted_payload),
    )
    db.add(rec)
    db.flush()
    return rec


@zk_router.post("/vault/objects", status_code=status.HTTP_201_CREATED)
def create_vault_object(
    payload: VaultObjectCreate,
    x_device_id: str | None = Header(default=None),
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    """Store an opaque client-encrypted object idempotently. Server cannot decrypt it."""
    _verify_device_not_revoked(db, user_id, x_device_id)
    rec = _upsert_vault_object(db, user_id, payload)
    db.commit()
    db.refresh(rec)
    return {
        "id": rec.id,
        "client_object_id": rec.client_object_id,
        "encryption_format_version": rec.encryption_format_version,
        "sync_version": rec.sync_version,
        "created_at": rec.created_at.isoformat(),
    }


@zk_router.get("/vault/objects")
def list_vault_objects(
    include_deleted: bool = Query(default=False),
    cursor: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
    x_device_id: str | None = Header(default=None),
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    _verify_device_not_revoked(db, user_id, x_device_id)
    q = db.query(EncryptedAssessment).filter(EncryptedAssessment.owner_id == user_id)
    if not include_deleted:
        q = q.filter(EncryptedAssessment.deleted.is_(False))
    rows = q.order_by(EncryptedAssessment.created_at.asc()).offset(cursor).limit(limit + 1).all()
    has_more = len(rows) > limit
    page_rows = rows[:limit]
    return {
        "objects": [
            {
                "id": r.id,
                "client_object_id": r.client_object_id,
                "encrypted_payload": r.encrypted_payload,
                "iv_b64": r.iv_b64,
                "aad_b64": r.aad_b64,
                "encryption_format_version": r.encryption_format_version,
                "sync_version": r.sync_version,
                "deleted": r.deleted,
                "created_at": r.created_at.isoformat(),
            }
            for r in page_rows
        ],
        "next_cursor": cursor + len(page_rows) if has_more else None,
        "has_more": has_more,
    }


@zk_router.delete("/vault/objects/{object_id}")
def delete_vault_object(
    object_id: str,
    x_device_id: str | None = Header(default=None),
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    _verify_device_not_revoked(db, user_id, x_device_id)
    rec = (
        db.query(EncryptedAssessment)
        .filter(EncryptedAssessment.id == object_id, EncryptedAssessment.owner_id == user_id)
        .first()
    )
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vault object not found.")
    rec.deleted = True
    rec.encrypted_payload = ""
    rec.ciphertext_size_bytes = 0
    rec.sync_version += 1
    db.commit()
    return {"deleted": True, "id": object_id}


@zk_router.post("/sync/push")
def sync_push(
    items: list[VaultObjectCreate],
    x_device_id: str | None = Header(default=None),
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    _verify_device_not_revoked(db, user_id, x_device_id)
    if len(items) > MAX_SYNC_BATCH:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Batch size exceeds maximum of {MAX_SYNC_BATCH} items.",
        )
    ids: list[str] = []
    for item in items:
        rec = _upsert_vault_object(db, user_id, item)
        ids.append(rec.id)
    db.add(SynchronisationEvent(owner_id=user_id, device_id=x_device_id, object_count=len(ids)))
    db.commit()
    return {"pushed": len(ids), "ids": ids}


@zk_router.get("/sync/pull")
def sync_pull(
    cursor: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
    x_device_id: str | None = Header(default=None),
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    return list_vault_objects(
        include_deleted=True,
        cursor=cursor,
        limit=limit,
        x_device_id=x_device_id,
        user_id=user_id,
        db=db,
    )


@zk_router.get("/devices")
def list_devices(
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    rows = db.query(UserDevice).filter(UserDevice.owner_id == user_id).all()
    return {
        "devices": [
            {
                "id": d.id,
                "device_name": d.device_name,
                "platform": d.platform,
                "enrolled_at": d.enrolled_at.isoformat(),
                "revoked_at": d.revoked_at.isoformat() if d.revoked_at else None,
            }
            for d in rows
        ]
    }


@zk_router.post("/devices/enrol", status_code=status.HTTP_201_CREATED)
def enrol_device(
    payload: DeviceEnrolRequest,
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    dev = UserDevice(
        owner_id=user_id,
        device_name=payload.device_name,
        platform=payload.platform,
        public_key_b64=payload.public_key_b64,
    )
    db.add(dev)
    db.commit()
    db.refresh(dev)
    return {"id": dev.id, "device_name": dev.device_name, "platform": dev.platform}


@zk_router.delete("/devices/{device_id}")
def revoke_device(
    device_id: str,
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    dev = (
        db.query(UserDevice)
        .filter(UserDevice.id == device_id, UserDevice.owner_id == user_id)
        .first()
    )
    if not dev:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Device not found.")
    dev.revoked_at = datetime.now(timezone.utc)
    db.add(DeviceRevocation(owner_id=user_id, device_id=device_id))
    db.commit()
    return {"revoked": True, "device_id": device_id}


@zk_router.get("/keys/envelopes")
def list_key_envelopes(
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    rows = db.query(EncryptedKeyEnvelope).filter(EncryptedKeyEnvelope.owner_id == user_id).all()
    return {
        "envelopes": [
            {
                "id": e.id,
                "device_id": e.device_id,
                "wrapped_key_b64": e.wrapped_key_b64,
                "salt_b64": e.salt_b64,
                "format_version": e.format_version,
            }
            for e in rows
        ]
    }


@zk_router.post("/keys/envelopes", status_code=status.HTTP_201_CREATED)
def store_key_envelope(
    payload: KeyEnvelopeCreate,
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    env = EncryptedKeyEnvelope(
        owner_id=user_id,
        device_id=payload.device_id,
        wrapped_key_b64=payload.wrapped_key_b64,
        salt_b64=payload.salt_b64,
        format_version=payload.format_version,
    )
    db.add(env)
    db.commit()
    db.refresh(env)
    return {"id": env.id, "stored": True}
