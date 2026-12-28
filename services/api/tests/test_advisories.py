from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_public_advisories():
    response = client.get("/api/v1/advisories?country=IN&language=ml")
    assert response.status_code == 200
    assert "max-age=3600" in response.headers["cache-control"]
    items = response.json()["items"]
    assert items and all(row["country"] == "IN" for row in items)
    assert "ഇന്ത്യ" in items[0]["title"]
    assert client.get("/api/v1/advisories?language=unknown").status_code == 422
    assert client.post("/api/v1/advisories").status_code == 405


def test_catalogue_has_both_regions_and_no_duplicate_ids():
    items = client.get("/api/v1/advisories").json()["items"]
    assert {item["country"] for item in items} == {"GB", "IN"}
    assert len(items) == len({item["id"] for item in items})


def test_offline_bundles_match_web_and_public_sources():
    import json
    from pathlib import Path

    root = Path(__file__).resolve().parents[3]
    for language in ("en", "ml"):
        web = root / "apps" / "web" / "messages" / f"{language}.json"
        android = root / "packages" / "localisation" / "safety" / f"{language}.json"
        tools = json.loads(web.read_text(encoding="utf-8"))["safetyTools"]
        assert tools == json.loads(android.read_text(encoding="utf-8"))
        items = client.get("/api/v1/advisories", params={"language": language}).json()["items"]
        assert tools["sources"] == [
            {"name": item["title"], "body": item["action"], "url": item["url"]}
            for item in items
        ]
