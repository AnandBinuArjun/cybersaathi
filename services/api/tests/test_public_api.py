from fastapi.testclient import TestClient
from app.public import app


def test_public_surface():
    assert {route.path for route in app.routes} == {
        "/healthz", "/api/v1/advisories", "/api/v1/emergency/categories",
        "/api/v1/emergency/guides/{category}",
    }
    assert all(route.methods == {"GET"} for route in app.routes)
    with TestClient(app) as client:
        assert client.get("/healthz").json()["mode"] == "public-guidance"
        assert client.get("/api/v1/advisories").json()["items"]
        for lang in ("en", "ml"):
            for region in ("IN", "GB", "AE"):
                response = client.get("/api/v1/emergency/guides/sent-money",
                                      params={"region": region, "language": lang})
                assert response.json()["region"] == region
                assert response.json()["language"] == lang
                assert response.headers["X-Frame-Options"] == "DENY"
