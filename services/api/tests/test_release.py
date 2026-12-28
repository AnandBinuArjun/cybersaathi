from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool
import pytest

from app.main import app
from app.db.session import get_db, Base
from app.core.auth import get_authenticated_user_id


@pytest.fixture()
def client(monkeypatch):
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    monkeypatch.setenv("COMMUNITY_DEDUP_SECRET", "synthetic-fixture-" * 3)
    with Session(engine) as session:
        app.dependency_overrides[get_db] = lambda: session
        try:
            yield TestClient(app)
        finally:
            app.dependency_overrides.pop(get_db, None)
            app.dependency_overrides.pop(get_authenticated_user_id, None)
    engine.dispose()


def account(name):
    app.dependency_overrides[get_authenticated_user_id] = lambda: name


def test_threshold(client):
    path = "/api/v1/community"
    account("one")
    assert client.post(path, json={"category": "jobs", "message": "fixture"}).status_code == 422
    for number in [1, 2, 3, 4, 4]:
        account(str(number))
        assert client.post(path, json={"category": "jobs"}).status_code == 200
    assert client.get(path).json()["items"] == []
    account("5")
    client.post(path, json={"category": "jobs"})
    assert client.get(path).json()["items"] == [{"category": "jobs", "count": 5}]


def test_sync_isolation_and_deletion(client):
    account("a")
    data = {"client_object_id": "test-id", "encrypted_payload": "synthetic-ciphertext",
            "iv_b64": "abcdefghijklmnop", "aad_b64": "context", "encryption_format_version": "transfer-v1"}
    result = client.post("/api/v1/sync/push", json=[data])
    assert result.status_code == 200
    obj = result.json()["ids"][0]
    account("b")
    assert client.get("/api/v1/sync/pull").json()["objects"] == []
    assert client.delete("/api/v1/vault/objects/" + obj).status_code == 404
    account("a")
    res = client.get("/api/v1/sync/pull")
    assert "no-store" in res.headers["cache-control"]
    assert res.json()["objects"][0]["encrypted_payload"] == data["encrypted_payload"]
    assert client.delete("/api/v1/vault/objects/" + obj).status_code == 200
    assert client.get("/api/v1/sync/pull").json()["objects"][0]["deleted"]


def test_offline_catalogue_matches():
    import json
    from pathlib import Path
    root = Path(__file__).resolve().parents[3]
    for locale in ["en.json", "ml.json"]:
        web = json.loads((root / "apps/web/messages" / locale).read_text(encoding="utf8"))
        for group in ["offline", "backup", "account"]:
            shared = json.loads((root / "packages/localisation" / group / locale).read_text(encoding="utf8"))
            assert web[group] == shared


def test_deployment_guard(monkeypatch):
    from app.core.config import Settings
    settings = Settings(app_env="production", cors_origins="https://web.example.invalid",
                        supabase_url="https://auth.example.invalid",
                        supabase_jwks_url="https://auth.example.invalid/auth/v1/.well-known/jwks.json",
                        database_url="postgresql+psycopg://db/service", supabase_jwt_secret="")
    monkeypatch.setenv("COMMUNITY_DEDUP_SECRET", "synthetic-fixture-" * 3)
    settings.validate_deployment()
    for field, value in [("app_env", "prodution"), ("database_url", "sqlite:///test.db"),
                         ("cors_origins", "*"), ("cors_origins", "http://localhost:3000"),
                         ("supabase_jwks_url", ""), ("supabase_jwt_secret", "test")]:
        with pytest.raises(RuntimeError):
            settings.model_copy(update={field: value}).validate_deployment()
    monkeypatch.delenv("COMMUNITY_DEDUP_SECRET")
    with pytest.raises(RuntimeError):
        settings.validate_deployment()


def test_account_export_and_confirmed_erasure(client):
    for user in ["alpha", "beta"]:
        account(user)
        item = {"client_object_id": user, "encrypted_payload": "synthetic-ciphertext-" + user,
                "iv_b64": "abcdefghijklmnop", "aad_b64": "context", "encryption_format_version": "transfer-v1"}
        assert client.post("/api/v1/sync/push", json=[item]).status_code == 200
        assert client.post("/api/v1/community", json={"category": "jobs"}).status_code == 200

    account("alpha")
    assert client.post("/api/v1/privacy/delete").status_code == 422
    export = client.post("/api/v1/privacy/export")
    assert "no-store" in export.headers["cache-control"]
    rows = export.json()["records"]
    assert [x["client_object_id"] for x in rows["encrypted_assessments"]] == ["alpha"]
    assert len(rows["community"]) == 1
    confirm = {"confirmation": "DELETE_APP_DATA"}
    assert client.post("/api/v1/privacy/delete", json=confirm).json()["identity_deleted"] is False
    assert not any(client.post("/api/v1/privacy/export").json()["records"].values())
    account("beta")
    other = client.post("/api/v1/privacy/export").json()["records"]
    assert len(other["community"]) == 1
    assert other["encrypted_assessments"][0]["client_object_id"] == "beta"
