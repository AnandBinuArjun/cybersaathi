import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.api.v1.zk_routes import (
    DeviceEnrolRequest,
    VaultObjectCreate,
    create_vault_object,
    delete_vault_object,
    enrol_device,
    list_devices,
    list_vault_objects,
    revoke_device,
)
from app.db.session import Base
from app.db import zk_models  # noqa: F401


def _db():
    engine = create_engine("sqlite:///:memory:", future=True)
    Base.metadata.create_all(engine)
    return sessionmaker(bind=engine)()


def test_zero_knowledge_vault_isolation_and_deletion():
    db = _db()
    created = create_vault_object(
        VaultObjectCreate(
            encrypted_payload="opaque_ciphertext_blob_base64url_123456",
            iv_b64="random_iv_12bytes",
            aad_b64="cybersaathi_v1",
        ),
        user_id="user-a",
        db=db,
    )
    assert created["encryption_format_version"] == "v1"

    # Owner sees 1 object; other user sees 0 and cannot delete
    assert len(list_vault_objects(include_deleted=False, user_id="user-a", db=db)["objects"]) == 1
    assert len(list_vault_objects(include_deleted=False, user_id="user-b", db=db)["objects"]) == 0
    with pytest.raises(HTTPException) as exc:
        delete_vault_object(created["id"], user_id="user-b", db=db)
    assert exc.value.status_code == 404

    # Owner deletion wipes ciphertext and marks tombstone
    res = delete_vault_object(created["id"], user_id="user-a", db=db)
    assert res["deleted"] is True
    assert len(list_vault_objects(include_deleted=False, user_id="user-a", db=db)["objects"]) == 0
    db.close()


def test_device_enrolment_and_revocation():
    db = _db()
    dev = enrol_device(
        DeviceEnrolRequest(device_name="Pixel 9", platform="android"),
        user_id="user-a",
        db=db,
    )
    assert len(list_devices(user_id="user-a", db=db)["devices"]) == 1
    revoked = revoke_device(dev["id"], user_id="user-a", db=db)
    assert revoked["revoked"] is True
    assert list_devices(user_id="user-a", db=db)["devices"][0]["revoked_at"] is not None
    db.close()
