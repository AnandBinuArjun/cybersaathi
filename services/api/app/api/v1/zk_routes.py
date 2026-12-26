from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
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


class VaultObjectCreate(BaseModel):
    encrypted_payload: str = Field(..., min_length=16, max_length=MAX_CIPHERTEXT_CHARS)
    iv_b64: str = Field(..., min_length=8, max_length=64)
    aad_b64: str = Field(..., min_length=4, max_length=128)
    encryption_format_version: str = Field(default="v1", max_length=16)


class DeviceEnrolRequest(BaseModel):
    device_name: str = Field(..., min_length=1, max_length=120)
    platform: str = Field(..., pattern="^(web|android)$")
    public_key_b64: str | None = Field(default=None, max_length=2048)


class KeyEnvelopeCreate(BaseModel):
    device_id: str | None = Field(default=None, max_length=36)
    wrapped_key_b64: str = Field(..., min_length=16, max_length=4096)
    salt_b64: str = Field(..., min_length=8, max_length=64)
    format_version: str = Field(default="v1", max_length=16)


@zk_router.post("/vault/objects", status_code=status.HTTP_201_CREATED)
def create_vault_object(
    payload: VaultObjectCreate,
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    """Store an opaque client-encrypted object. Server cannot decrypt it."""
    rec = EncryptedAssessment(
        owner_id=user_id,
        encrypted_payload=payload.encrypted_payload,
        iv_b64=payload.iv_b64,
        aad_b64=payload.aad_b64,
        encryption_format_version=payload.encryption_format_version,
        ciphertext_size_bytes=len(payload.encrypted_payload),
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return {
        "id": rec.id,
        "encryption_format_version": rec.encryption_format_version,
        "sync_version": rec.sync_version,
        "created_at": rec.created_at.isoformat(),
    }


@zk_router.get("/vault/objects")
def list_vault_objects(
    include_deleted: bool = Query(default=False),
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    q = db.query(EncryptedAssessment).filter(EncryptedAssessment.owner_id == user_id)
    if not include_deleted:
        q = q.filter(EncryptedAssessment.deleted.is_(False))
    rows = q.order_by(EncryptedAssessment.created_at.desc()).limit(100).all()
    return {
        "objects": [
            {
                "id": r.id,
                "encrypted_payload": r.encrypted_payload,
                "iv_b64": r.iv_b64,
                "aad_b64": r.aad_b64,
                "encryption_format_version": r.encryption_format_version,
                "sync_version": r.sync_version,
                "deleted": r.deleted,
                "created_at": r.created_at.isoformat(),
            }
            for r in rows
        ]
    }


@zk_router.delete("/vault/objects/{object_id}")
def delete_vault_object(
    object_id: str,
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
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
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    created_ids: list[str] = []
    for item in items[:50]:
        rec = EncryptedAssessment(
            owner_id=user_id,
            encrypted_payload=item.encrypted_payload,
            iv_b64=item.iv_b64,
            aad_b64=item.aad_b64,
            encryption_format_version=item.encryption_format_version,
            ciphertext_size_bytes=len(item.encrypted_payload),
        )
        db.add(rec)
        db.flush()
        created_ids.append(rec.id)
    db.add(SynchronisationEvent(owner_id=user_id, object_count=len(created_ids)))
    db.commit()
    return {"pushed": len(created_ids), "ids": created_ids}


@zk_router.get("/sync/pull")
def sync_pull(
    user_id: str = Depends(get_authenticated_user_id),
    db: Session = Depends(get_db),
) -> dict:
    return list_vault_objects(include_deleted=True, user_id=user_id, db=db)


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
