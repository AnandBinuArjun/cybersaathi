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
    sync_pull,
    sync_push,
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
            client_object_id="obj-1",
            encrypted_payload="opaque_ciphertext_blob_base64url_123456",
            iv_b64="random_iv_12bytes",
            aad_b64="cybersaathi_v1",
        ),
        x_device_id=None,
        user_id="user-a",
        db=db,
    )
    assert created["encryption_format_version"] == "v1"

    # Idempotent retry does not create a duplicate
    retry = create_vault_object(
        VaultObjectCreate(
            client_object_id="obj-1",
            encrypted_payload="opaque_ciphertext_blob_base64url_123456",
            iv_b64="random_iv_12bytes",
            aad_b64="cybersaathi_v1",
        ),
        x_device_id=None,
        user_id="user-a",
        db=db,
    )
    assert retry["id"] == created["id"]

    # Owner sees 1 object; other user sees 0 and cannot delete
    assert len(list_vault_objects(include_deleted=False, cursor=0, limit=50, x_device_id=None, user_id="user-a", db=db)["objects"]) == 1
    assert len(list_vault_objects(include_deleted=False, cursor=0, limit=50, x_device_id=None, user_id="user-b", db=db)["objects"]) == 0
    with pytest.raises(HTTPException) as exc:
        delete_vault_object(created["id"], x_device_id=None, user_id="user-b", db=db)
    assert exc.value.status_code == 404

    # Owner deletion wipes ciphertext and propagates tombstone
    res = delete_vault_object(created["id"], x_device_id=None, user_id="user-a", db=db)
    assert res["deleted"] is True
    assert len(list_vault_objects(include_deleted=False, cursor=0, limit=50, x_device_id=None, user_id="user-a", db=db)["objects"]) == 0
    pulled = sync_pull(cursor=0, limit=50, x_device_id=None, user_id="user-a", db=db)
    assert pulled["objects"][0]["deleted"] is True
    db.close()


def test_sync_pagination_150_records_and_revoked_device_rejection():
    db = _db()
    dev = enrol_device(
        DeviceEnrolRequest(device_name="Pixel 9", platform="android"),
        user_id="user-a",
        db=db,
    )

    items = [
        VaultObjectCreate(
            client_object_id=f"c-{i}",
            encrypted_payload=f"ciphertext_payload_{i:04d}_abcdefgh",
            iv_b64="iv_12bytes_b64",
            aad_b64="aad_v1",
        )
        for i in range(150)
    ]
    pushed = sync_push(items, x_device_id=dev["id"], user_id="user-a", db=db)
    assert pushed["pushed"] == 150

    # Paginate 100 + 50
    p1 = sync_pull(cursor=0, limit=100, x_device_id=dev["id"], user_id="user-a", db=db)
    assert len(p1["objects"]) == 100
    assert p1["has_more"] is True
    p2 = sync_pull(cursor=p1["next_cursor"], limit=100, x_device_id=dev["id"], user_id="user-a", db=db)
    assert len(p2["objects"]) == 50
    assert p2["has_more"] is False

    # Revoke device and verify subsequent sync is rejected with 403
    revoke_device(dev["id"], user_id="user-a", db=db)
    with pytest.raises(HTTPException) as exc:
        sync_pull(cursor=0, limit=50, x_device_id=dev["id"], user_id="user-a", db=db)
    assert exc.value.status_code == 403
    db.close()
