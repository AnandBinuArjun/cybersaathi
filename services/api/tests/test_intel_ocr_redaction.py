from app.intelligence.base import ProviderState
from app.intelligence.orchestrator import run_threat_intelligence
from app.intelligence.privacy_filter import is_url_safe_for_external_lookup
from app.services.ocr import MAX_IMAGE_BYTES, verify_image_signature
from app.services.redaction import redact_sensitive_content


def test_pii_redaction_preserves_intent():
    orig = "Send OTP 123456 immediately to myupi@okicici or call +91 9876543210."
    redacted, detected = redact_sensitive_content(orig)
    assert "123456" not in redacted
    assert "myupi@okicici" not in redacted
    assert "9876543210" not in redacted
    assert "Send OTP [OTP] immediately" in redacted
    assert "OTP_OR_PIN" in detected
    assert "UPI_ID" in detected
    assert "PHONE_NUMBER" in detected


def test_image_signature_validation():
    assert verify_image_signature(b"\x89PNG\r\n\x1a\n" + b"0" * 20) == (True, "png")
    assert verify_image_signature(b"\xff\xd8\xff\xe0" + b"0" * 20) == (True, "jpeg")
    assert verify_image_signature(b"RIFF\x00\x00\x00\x00WEBP" + b"0" * 20) == (True, "webp")
    assert verify_image_signature(b"MZ_FAKE_EXE") == (False, "UNSUPPORTED_IMAGE_SIGNATURE")
    assert verify_image_signature(b"") == (False, "EMPTY_FILE")
    assert verify_image_signature(b"\x89PNG\r\n\x1a\n" + b"0" * MAX_IMAGE_BYTES) == (False, "FILE_TOO_LARGE")


def test_threat_intel_privacy_filter_and_not_configured(monkeypatch):
    from app.core.config import get_settings
    monkeypatch.setenv("GOOGLE_WEB_RISK_API_KEY", "")
    monkeypatch.setenv("VIRUSTOTAL_API_KEY", "")
    monkeypatch.setenv("URLHAUS_ENABLED", "false")
    get_settings.cache_clear()

    safe, reason = is_url_safe_for_external_lookup("https://example.com/reset-password?token=abc")
    assert safe is False
    assert reason == "SENSITIVE_AUTH_OR_RESET_URL"

    skipped = run_threat_intelligence("https://example.com/reset-password?token=abc")
    assert skipped[0].state == ProviderState.SKIPPED_FOR_PRIVACY

    results = run_threat_intelligence("https://example.com/promo")
    assert all(r.state == ProviderState.NOT_CONFIGURED for r in results)
