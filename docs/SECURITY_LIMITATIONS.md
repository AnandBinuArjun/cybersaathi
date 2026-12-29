# Security limitations

[CyberSaathi](../README.md) / [Documentation](README.md) / Review privacy and security

| Boundary | What users and operators should expect |
| --- | --- |
| Browser delivery | The web vault depends on trusted application code and a trustworthy device. An unlocked screen or compromised browser can expose content. |
| Loss of credentials | An encrypted backup still needs its passphrase or recovery key. The account password cannot substitute for either one. |
| Sharing | Anyone with the encrypted packet and its key may read it. The client deadline cannot withdraw a copy already made. |
| Optional online checks | A server or provider can read inputs sent for processing. Masking can miss private details. |
| Account removal | Online application deletion leaves sign-in identity, local files and audit records separate. Confirm infrastructure backup expiry with the operator. |
| Cloud deletion | A single transfer deletion leaves a marker. Imported and downloaded copies are independent. |
| Detection | A quiet result cannot establish safety. Rule tests and emulator checks leave real-world performance uncertain. |

## Evidence still needed

Independent security review, hardware validation, representative consumer trials and production retention verification remain release work. The [dependency workflow](../.github/workflows/security.yml) is advisory. Its green badge alone cannot establish that the dependency review passed.

[Privacy modes](PRIVACY_ARCHITECTURE.md) · [Release checks](RELEASE_5.md) · [Known issues](../KNOWN_ISSUES.md)
