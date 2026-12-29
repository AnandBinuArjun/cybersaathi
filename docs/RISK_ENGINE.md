# How to read an assessment

[CyberSaathi](../README.md) / [Documentation](README.md) / Understand the system

**Risk** describes the warning signs detected in the input. **Confidence** describes how much support the rules found for that assessment. Neither number of matches nor confidence is a measured probability of fraud.

```mermaid
flowchart TD
    A["Reviewed text or OCR output"] --> B["Normalise text and identify language"]
    B --> C["Evaluate sentence context and rule matches"]
    B --> D["Mask sensitive values in the preview"]
    U["Link or QR payload"] --> V["Inspect structure and destination"]
    C --> E["Combine findings and counterevidence"]
    V --> E
    E --> F["Risk and confidence"]
    D --> G["Explanation, actions and limitations"]
    F --> G
```

## Why context matters

| Fictional example | What to examine |
| --- | --- |
| “Never share your OTP.” | A warning against sharing is protective advice. |
| “Share your OTP now or your account will be blocked.” | A credential request arrives with pressure to act. |
| “Pay a processing fee before your interview.” | A payment request is tied to employment. |
| “Here is the link.” | Too little context can leave the assessment uncertain. |

## Result vocabulary

| Field | Values |
| --- | --- |
| `risk_level` | `INSUFFICIENT_INFO`, `LOW_OBSERVED_RISK`, `CAUTION`, `SUSPICIOUS`, `HIGH`, `CRITICAL` |
| `confidence` | `LOW`, `MODERATE`, `HIGH` |

Look at the evidence before acting. Link checks can flag shortened addresses, unusual hostname structures and lookalikes. QR checks can identify payment requests and other payloads. A recognisable name or logo does not prove ownership.

## Find the implementation

[Browser rules](../apps/web/src/lib/localEngine/riskEngine.ts) · [Android rules](../apps/android/app/src/main/java/com/cybersaathi/app/domain/detection/RiskEngine.kt) · [API engines](../services/api/app/engines) · [Comparison tests](CROSS_PLATFORM_PARITY.md)

![Example with a request for a secret and a threat of account suspension](screenshots/web-assessment.png)
