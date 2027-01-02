from fastapi.testclient import TestClient
from app.public import app


def test_public_surface():
    # Assert the externally observable HTTP surface instead of depending on
    # FastAPI's internal route representation, which changes across releases.
    public_routes = [
        ("/healthz", {}),
        ("/api/v1/advisories", {}),
        ("/api/v1/emergency/categories", {}),
        ("/api/v1/emergency/guides/sent-money", {"region": "IN", "language": "en"}),
    ]
    with TestClient(app) as client:
        for path, params in public_routes:
            response = client.get(path, params=params)
            assert response.status_code == 200
            assert client.post(path, params=params).status_code == 405

        assert client.get("/healthz").json()["mode"] == "public-guidance"
        assert client.get("/api/v1/advisories").json()["items"]
        assert client.get("/api/v1/emergency/categories").json()["categories"]
        for lang in ("en", "ml"):
            for region in ("IN", "GB", "AE"):
                response = client.get(
                    "/api/v1/emergency/guides/sent-money",
                    params={"region": region, "language": lang},
                )
                assert response.json()["region"] == region
                assert response.json()["language"] == lang
                assert response.headers["X-Frame-Options"] == "DENY"
