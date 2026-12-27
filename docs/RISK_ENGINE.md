# CyberSaathi Risk Assessment Engine

## Risk Assessment Pipeline

```mermaid
flowchart TD
    Raw["Untrusted Input (Text / URL / QR / OCR Text)"] --> Norm["Unicode NFKC & Whitespace Normalisation"]
    Norm --> Lang["Language Detection (en / ml / manglish / mixed)"]
    Lang --> PII["PII Detection & Redaction (OTP, Phone, Aadhaar, PAN, UPI, Email)"]
    PII --> Sent["Sentence-Level Context & Negation Analysis"]
    Sent --> Rules["Independent Evidence Groups (Credentials, Recruitment, Coercion, Financial, URL)"]
    Rules --> Sep["Separate Risk Level vs Evidence Confidence"]
    Sep --> Out["Bilingual Explanation + Actions + Limitations"]
```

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

## Sample Output

![CyberSaathi Assessment Result](screenshots/web-assessment.png)
