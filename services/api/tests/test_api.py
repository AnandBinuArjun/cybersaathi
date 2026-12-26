import asyncio
import httpx

from app.main import app


def _request(method: str, path: str, **kwargs) -> httpx.Response:
    async def _call() -> httpx.Response:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            return await client.request(method, path, **kwargs)

    return asyncio.run(_call())


def test_health_endpoint():
    res = _request("GET", "/api/v1/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["providers"]["deterministic_rules"] is True


def test_ordinary_legitimate_message():
    res = _request(
        "POST",
        "/api/v1/analyses/message",
        json={
            "text": "Hi Amma, I reached the office safely. Will call you after dinner.",
            "language": "en",
            "region": "IN",
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert data["risk_level"] == "LOW_OBSERVED_RISK"
    assert any("never guarantees" in lim.lower() for lim in data["limitations"])


def test_suspicious_otp_and_pii_redaction():
    res = _request(
        "POST",
        "/api/v1/analyses/message",
        json={
            "text": "URGENT: Your bank account will be blocked today. Share OTP: 482910 and call +91 9876543210 immediately.",
            "language": "en",
            "region": "IN",
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert data["risk_level"] == "CRITICAL"
    assert "482910" not in (data["redacted_preview"] or "")
    assert "9876543210" not in (data["redacted_preview"] or "")
    assert "OTP_OR_PIN" in data["pii_detected"]


def test_recruitment_fee_scam():
    res = _request(
        "POST",
        "/api/v1/analyses/message",
        json={
            "text": "Congratulations! Part-time job work from home. Earn Rs 5000 daily. Pay registration fee Rs 999 via UPI.",
            "language": "en",
            "region": "IN",
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert data["risk_level"] in {"HIGH", "CRITICAL"}
    assert data["category"] == "RECRUITMENT_FRAUD"


def test_delivery_impersonation_scam():
    res = _request(
        "POST",
        "/api/v1/analyses/message",
        json={
            "text": "Royal Mail: Your parcel delivery failed due to unpaid customs fee. Update address at http://royalmail-redelivery.xyz",
            "language": "en",
            "region": "GB",
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert data["risk_level"] in {"HIGH", "CRITICAL"}


def test_malayalam_scam_message_and_language_switch():
    res = _request(
        "POST",
        "/api/v1/analyses/message",
        json={
            "text": "നിങ്ങളുടെ ബാങ്ക് അക്കൗണ്ട് ബ്ലോക്ക് ആകും. ഉടൻ OTP: 123456 അയക്കൂ.",
            "language": "ml",
            "region": "IN",
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert data["risk_level"] == "CRITICAL"
    assert data["language"] == "ml"
    assert len(data["indicators"]) >= 1

    # Re-fetch in English using access_token
    get_res = _request(
        "GET",
        f"/api/v1/analyses/{data['assessment_id']}?language=en",
        headers={"X-Assessment-Token": data["access_token"]},
    )
    assert get_res.status_code == 200
    assert get_res.json()["language"] == "en"


def test_url_ssrf_and_lookalike_detection():
    ssrf_res = _request(
        "POST",
        "/api/v1/analyses/url",
        json={"url": "http://169.254.169.254/latest/meta-data", "language": "en", "region": "IN"},
    )
    assert ssrf_res.status_code == 201
    assert ssrf_res.json()["url_details"]["ssrf_safe"] is False

    lookalike_res = _request(
        "POST",
        "/api/v1/analyses/url",
        json={"url": "https://sbi-kyc-verify.xyz/login?token=secret123", "language": "en", "region": "IN"},
    )
    assert lookalike_res.status_code == 201
    ldata = lookalike_res.json()
    assert ldata["url_details"]["lookalike_brand"] == "SBI"
    assert "secret123" not in ldata["url_details"]["normalized_url"]
    assert ldata["risk_level"] in {"HIGH", "CRITICAL"}


def test_qr_upi_and_plain_text():
    upi_res = _request(
        "POST",
        "/api/v1/analyses/qr",
        json={"payload": "upi://pay?pa=helpdesk@upi&pn=VerifyRefund&am=2500", "language": "en", "region": "IN"},
    )
    assert upi_res.status_code == 201
    udata = upi_res.json()
    assert udata["qr_details"]["payload_type"] == "UPI_PAYMENT"
    assert udata["qr_details"]["parsed_fields"]["amount"] == "2500"

    text_res = _request(
        "POST",
        "/api/v1/analyses/qr",
        json={"payload": "Welcome to Kochi Metro Station", "language": "en", "region": "IN"},
    )
    assert text_res.status_code == 201
    assert text_res.json()["qr_details"]["payload_type"] == "TEXT"
    assert text_res.json()["risk_level"] == "LOW_OBSERVED_RISK"


def test_unauthorized_access_and_delete_analysis():
    res = _request(
        "POST",
        "/api/v1/analyses/message",
        json={"text": "Test message for deletion check.", "language": "en", "region": "IN"},
    )
    aid = res.json()["assessment_id"]
    token = res.json()["access_token"]

    # Missing token -> 401
    assert _request("GET", f"/api/v1/analyses/{aid}").status_code == 401
    # Wrong token -> 404
    assert _request("GET", f"/api/v1/analyses/{aid}", headers={"X-Assessment-Token": "wrong"}).status_code == 404

    # Delete with valid token -> 200
    del_res = _request("DELETE", f"/api/v1/analyses/{aid}", headers={"X-Assessment-Token": token})
    assert del_res.status_code == 200
    assert del_res.json()["deleted"] is True

    # Subsequent GET -> 404
    assert _request("GET", f"/api/v1/analyses/{aid}", headers={"X-Assessment-Token": token}).status_code == 404


def test_emergency_categories_and_guides():
    cat_res = _request("GET", "/api/v1/emergency/categories?language=ml")
    assert cat_res.status_code == 200
    assert len(cat_res.json()["categories"]) == 11

    guide_res = _request("GET", "/api/v1/emergency/guides/sent-money?region=IN&language=en")
    assert guide_res.status_code == 200
    g = guide_res.json()
    assert g["region"] == "IN"
    assert any(r["contact"] == "1930" for r in g["official_resources"])
