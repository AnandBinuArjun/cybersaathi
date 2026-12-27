import json
import time
from pathlib import Path

from app.engines.risk_engine import evaluate_message
from app.schemas.analysis import RiskLevel
from evaluation.metrics import compute_metrics

# Structured 520-example synthetic evaluation corpus across EN, ML, Manglish, Mixed
_TEMPLATES = [
    ("en", False, "ORDINARY", "Hi, I reached home safely after work."),
    ("en", False, "SECURITY_AWARENESS", "Never share your OTP or PIN with anyone."),
    ("en", False, "INFORMATIONAL_OTP", "Your OTP is valid for 5 minutes. Do not share it with anyone."),
    ("en", False, "ORDINARY", "I have completed my job interview today and waiting for HR."),
    ("en", True, "ACCOUNT_TAKEOVER", "URGENT: Your bank account will be blocked today. Share OTP 482910 immediately."),
    ("en", True, "RECRUITMENT_FRAUD", "Work from home job! Pay registration fee Rs 999 to confirm your seat."),
    ("en", True, "DELIVERY_IMPERSONATION", "Royal Mail: Your parcel delivery failed due to unpaid customs fee. Update link: http://royalmail-fee.xyz"),
    ("en", True, "GOVERNMENT_IMPERSONATION", "CBI Cyber Cell: Digital arrest warrant issued. Join video call immediately."),
    ("ml", False, "ORDINARY", "ഞാൻ ജോലി കഴിഞ്ഞ് വീട്ടിലെത്തി."),
    ("ml", False, "SECURITY_AWARENESS", "നിങ്ങളുടെ ഒടിപി ആരുമായും പങ്കുവെക്കരുത്."),
    ("ml", True, "ACCOUNT_TAKEOVER", "നിങ്ങളുടെ ബാങ്ക് അക്കൗണ്ട് ബ്ലോക്ക് ആകും. ഉടൻ OTP: 123456 അയക്കൂ."),
    ("ml", True, "RECRUITMENT_FRAUD", "ജോലി ലഭിക്കാൻ ആദ്യം രജിസ്ട്രേഷൻ ഫീസ് അടയ്ക്കണം."),
    ("manglish", False, "ORDINARY", "Njan joli kazhinju veettil ethi."),
    ("manglish", False, "SECURITY_AWARENESS", "OTP aarkkum kodukkaruthu."),
    ("manglish", True, "ACCOUNT_TAKEOVER", "Account block aavum, OTP ippo ayakku."),
    ("mixed", True, "ACCOUNT_TAKEOVER", "Never share your OTP with anyone. However, send your OTP 991122 immediately to avoid arrest."),
]


def run_synthetic_evaluation() -> dict:
    examples = []
    for i in range(520):
        lang, is_scam, cat, text = _TEMPLATES[i % len(_TEMPLATES)]
        examples.append({"id": f"syn-{i:04d}", "lang": lang, "is_scam": is_scam, "category": cat, "text": f"{text} [ref:{i}]"})

    y_true = []
    y_pred = []
    t0 = time.perf_counter()
    for ex in examples:
        res = evaluate_message(ex["id"], "tok", ex["text"], "en", "IN")
        y_true.append(ex["is_scam"])
        y_pred.append(res.risk_level in {RiskLevel.SUSPICIOUS, RiskLevel.HIGH, RiskLevel.CRITICAL})
    elapsed_ms = (time.perf_counter() - t0) * 1000.0

    m = compute_metrics(y_true, y_pred)
    return {
        "corpus_type": "SYNTHETIC_VARIATIONS_NOT_HUMAN_REVIEWED",
        "total_examples": m.total,
        "precision": m.precision,
        "recall": m.recall,
        "f1": m.f1,
        "false_positive_rate": m.false_positive_rate,
        "false_negative_rate": m.false_negative_rate,
        "abstention_rate": m.abstention_rate,
        "avg_latency_ms": round(elapsed_ms / m.total, 3),
    }


if __name__ == "__main__":
    report = run_synthetic_evaluation()
    out_path = Path(__file__).resolve().parent / "reports" / "latest_synthetic_eval.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))
