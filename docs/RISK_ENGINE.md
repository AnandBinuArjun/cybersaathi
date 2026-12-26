# CyberSaathi Risk Assessment Engine (`v1.0.0`)

## Design Principles
1. **Transparent & Deterministic:** Does not depend on an LLM. Every indicator maps to an explicit, auditable rule.
2. **Severity vs. Confidence Separation:**
   - **Risk Levels:** `LOW_OBSERVED_RISK`, `CAUTION`, `SUSPICIOUS`, `HIGH`, `CRITICAL`, `INSUFFICIENT_INFO`
   - **Confidence Levels:** `LOW`, `MODERATE`, `HIGH`
3. **No False Guarantees:** CyberSaathi never states that a message, URL, or sender is "100% safe". Even `LOW_OBSERVED_RISK` includes limitations explaining what could not be verified.
4. **No Arbitrary Percentages:** Numerical scores are never exposed as fabricated probabilities.

## Rule Categories Evaluated
- **Urgency & Coercion:** Immediate deadlines ("within 2 hours", "account will be blocked today", "legal action", "digital arrest").
- **Credential & Secret Harvesting:** Requests for OTP, PIN, CVV, password, ATM PIN, or remote screen-sharing apps (AnyDesk, TeamViewer, QuickSupport).
- **Payment & Financial Redirection:** Suspicious UPI collect/pay requests, advance recruitment fees, processing fees, crypto/guaranteed return promises, fake lottery/refund claims.
- **Brand & Authority Impersonation:** Impersonation of banks, courier/delivery services, government/police/customs ("digital arrest", TRAI, CBI, HMRC, Royal Mail, Emirates Post, Dubai Police) combined with unofficial domains or personal phone numbers.
- **Link & Domain Anomalies:** URL shorteners, IP-address URLs, punycode/IDN homographs (`xn--`), lookalike domains, suspicious TLDs, or mismatched display/target domains.
- **Recruitment & Job Fraud:** Unsolicited job offers with high pay, immediate hiring without interview, and requests for registration/training/visa fees.

## Output Contract
Every assessment returns:
- `assessment_id`, `access_token`, `risk_level`, `confidence`, `category`
- `summary`, `indicators` (with `type`, `severity`, `description`), `conflicting_evidence`, `missing_information`
- `recommended_actions`, `actions_to_avoid`, `official_resources`, `limitations`
- `redacted_preview` (showing masked PII if detected)
- `analyzed_at`, `engine_version`, `source_availability`
