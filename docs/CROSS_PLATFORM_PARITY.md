# Cross-Platform Parity & Detection Evaluation

## Parity Suite
Both Python (`services/api/app/engines/risk_engine.py`) and TypeScript (`apps/web/src/lib/localEngine/riskEngine.ts`) implement the same deterministic rule set (`v2.0.0`) across:
- English, Malayalam, Manglish, and mixed-language messages
- Protective OTP advice (`LOW_OBSERVED_RISK` / `SECURITY_AWARENESS`)
- Informational OTP notifications (`LOW_OBSERVED_RISK`)
- Critical credential harvesting (`CRITICAL`)
- Recruitment advance-fee fraud (`RECRUITMENT_FRAUD`)
- Brand-impersonating URLs & UPI/Wi-Fi QR payloads

## Limitations
- Measured `1.0` precision / `1.0` recall / `0.0` FPR on the 13-item synthetic regression corpus (`regression_corpus.json`); this is a regression fixture, not a 500+ human-reviewed evaluation benchmark.
