import json
import time
from pathlib import Path

from app.engines.risk_engine import evaluate_message, evaluate_qr, evaluate_url
from app.schemas.analysis import RiskLevel
from app.services.ephemeral_store import EphemeralAssessmentStore
from evaluation.metrics import compute_metrics


def test_confirmed_english_false_positives_and_positives():
    # 1. Protective advice
    r1 = evaluate_message("a1", "t1", "Never share your OTP with anyone.", "en", "IN")
    assert r1.risk_level == RiskLevel.LOW_OBSERVED_RISK
    assert r1.category == "SECURITY_AWARENESS"
    assert len(r1.conflicting_evidence) >= 1

    # 2. Informational OTP notice
    r2 = evaluate_message("a2", "t2", "Your OTP expires in 5 minutes.", "en", "IN")
    assert r2.risk_level == RiskLevel.LOW_OBSERVED_RISK

    # 3. Ordinary job conversation
    r3 = evaluate_message("a3", "t3", "I have completed my job interview today.", "en", "IN")
    assert r3.risk_level == RiskLevel.LOW_OBSERVED_RISK

    # 4. Critical credential request
    r4 = evaluate_message("a4", "t4", "Please send me your OTP immediately or your account will be blocked.", "en", "IN")
    assert r4.risk_level == RiskLevel.CRITICAL

    # 5. User reporting recruitment advance-fee fraud
    r5 = evaluate_message("a5", "t5", "I received a job offer asking for an advance registration fee.", "en", "IN")
    assert r5.risk_level in {RiskLevel.HIGH, RiskLevel.SUSPICIOUS, RiskLevel.CRITICAL}
    assert r5.category == "RECRUITMENT_FRAUD"


def test_confirmed_malayalam_and_manglish_regression_cases():
    # Malayalam ordinary
    m1 = evaluate_message("m1", "t1", "ഞാൻ ജോലി കഴിഞ്ഞ് വീട്ടിലെത്തി.", "ml", "IN")
    assert m1.risk_level == RiskLevel.LOW_OBSERVED_RISK
    assert m1.detected_language == "ml"

    # Malayalam protective advice
    m2 = evaluate_message("m2", "t2", "നിങ്ങളുടെ ഒടിപി ആരുമായും പങ്കുവെക്കരുത്.", "ml", "IN")
    assert m2.risk_level == RiskLevel.LOW_OBSERVED_RISK
    assert m2.category == "SECURITY_AWARENESS"

    # Malayalam critical credential request
    m3 = evaluate_message("m3", "t3", "നിങ്ങളുടെ ബാങ്ക് അക്കൗണ്ട് ബ്ലോക്ക് ആകും. ഉടൻ OTP: 123456 അയക്കൂ.", "ml", "IN")
    assert m3.risk_level == RiskLevel.CRITICAL
    assert "123456" not in (m3.redacted_preview or "")

    # Malayalam recruitment advance-fee
    m4 = evaluate_message("m4", "t4", "ജോലി ലഭിക്കാൻ ആദ്യം രജിസ്ട്രേഷൻ ഫീസ് അടയ്ക്കണം.", "ml", "IN")
    assert m4.risk_level in {RiskLevel.HIGH, RiskLevel.SUSPICIOUS, RiskLevel.CRITICAL}
    assert m4.category == "RECRUITMENT_FRAUD"

    # Manglish ordinary
    mg1 = evaluate_message("mg1", "t1", "Njan joli kazhinju veettil ethi.", "en", "IN")
    assert mg1.risk_level == RiskLevel.LOW_OBSERVED_RISK
    assert mg1.detected_language == "manglish"

    # Manglish protective
    mg2 = evaluate_message("mg2", "t2", "OTP aarkkum kodukkaruthu.", "en", "IN")
    assert mg2.risk_level == RiskLevel.LOW_OBSERVED_RISK

    # Manglish critical
    mg3 = evaluate_message("mg3", "t3", "Account block aavum, OTP ippo ayakku.", "en", "IN")
    assert mg3.risk_level == RiskLevel.CRITICAL


def test_protective_phrase_cannot_suppress_malicious_sentence():
    msg = "Never share your OTP with anyone. Please send me your OTP 445566 immediately or your account will be blocked."
    res = evaluate_message("mix1", "tok1", msg, "en", "IN")
    assert res.risk_level == RiskLevel.CRITICAL
    assert any(i.type == "CREDENTIAL_HARVESTING" for i in res.indicators)


def test_ephemeral_store_zero_raw_retention_and_expiry():
    store = EphemeralAssessmentStore(auto_sweep=False)
    secret_msg = "URGENT: Share OTP 778899 immediately to +91 9876543210."
    res = store.create("message", secret_msg, "en", "IN", ttl_seconds=1)

    # Verify raw secret OTP/phone is NOT stored in the internal record
    internal_rec = store._records[res.assessment_id]
    assert "778899" not in str(internal_rec)
    assert "9876543210" not in str(internal_rec)

    # Language switching works from evidence codes without raw text
    ml_res = store.get(res.assessment_id, res.access_token, "ml")
    assert ml_res is not None
    assert ml_res.language == "ml"
    assert ml_res.risk_level == RiskLevel.CRITICAL

    # Wrong token is rejected
    assert store.get(res.assessment_id, "wrong-token", "en") is None
    assert store.delete(res.assessment_id, "wrong-token") is False

    # Immediate deletion works
    assert store.delete(res.assessment_id, res.access_token) is True
    assert store.get(res.assessment_id, res.access_token, "en") is None

    # Automatic expiry works
    res2 = store.create("url", "https://sbi-kyc-verify.xyz", "en", "IN", ttl_seconds=0)
    time.sleep(0.05)
    assert store.get(res2.assessment_id, res2.access_token, "en") is None


def test_regression_corpus_metrics():
    corpus_path = Path(__file__).resolve().parent.parent / "evaluation" / "datasets" / "regression_corpus.json"
    items = json.loads(corpus_path.read_text(encoding="utf-8"))
    y_true = []
    y_pred = []
    for item in items:
        r = evaluate_message(item["id"], "tok", item["text"], "en", "IN")
        y_true.append(item["is_scam"])
        y_pred.append(r.risk_level in {RiskLevel.SUSPICIOUS, RiskLevel.HIGH, RiskLevel.CRITICAL})

    m = compute_metrics(y_true, y_pred)
    assert m.precision == 1.0
    assert m.recall == 1.0
    assert m.false_positive_rate == 0.0


def test_url_and_qr_safety():
    u = evaluate_url("u1", "t1", "http://127.0.0.1/admin", "en", "IN")
    assert u.url_details is not None
    assert u.url_details.ssrf_safe is False

    q = evaluate_qr("q1", "t1", "upi://pay?pa=scammer@upi&pn=Refund&am=1000", "en", "IN")
    assert q.qr_details is not None
    assert q.qr_details.payload_type == "UPI_PAYMENT"
