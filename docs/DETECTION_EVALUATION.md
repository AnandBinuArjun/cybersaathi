# CyberSaathi Detection Evaluation Report

## Synthetic Evaluation Run (520 Examples)
- **Runner:** `services/api/evaluation/evaluation_runner.py`
- **Corpus Type:** `SYNTHETIC_VARIATIONS_NOT_HUMAN_REVIEWED` (template-generated variations across English, Malayalam, Manglish, and mixed-language messages).
- **Total Examples:** `520`
- **Precision:** `1.0`
- **Recall:** `1.0`
- **F1 Score:** `1.0`
- **False Positive Rate:** `0.0`
- **False Negative Rate:** `0.0`
- **Abstention Rate:** `0.0`
- **Average Latency:** `0.258 ms/message`

## Dataset Limitations
These numbers measure deterministic rule coverage on **synthetic template variations**, NOT real-world wild scam traffic. An independent, human-reviewed evaluation corpus is required before making production accuracy claims.
