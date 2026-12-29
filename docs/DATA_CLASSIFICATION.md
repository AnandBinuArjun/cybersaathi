# Data classification

[CyberSaathi](../README.md) / [Documentation](README.md) / Review privacy and security

Use this policy when adding a field, choosing where to store it or deciding what belongs in a diagnostic report. These are handling expectations. Check current behaviour against the [data inventory](DATA_FLOW_INVENTORY.md).

| Class | Examples | Handling rule |
| --- | --- | --- |
| A · Private content | Messages, screenshots, scan results, notes, private URLs and QR payloads | Process locally by default. Encrypt vault records and transfers. Review any separate online submission. |
| B · Account information | Profile, language, preferences and progress | Collect only required fields. Restrict access and define deletion behaviour. |
| C · Operational metadata | Account and device identifiers, times, sizes and request IDs | Limit access and retention. Exclude private content from names and identifiers. |
| D · Public guidance | Reviewed resources, lessons and published advisories | Track source, scope and review date. Recheck details before release. |

## Never include secrets in evidence

Keep passwords, tokens, recovery keys, signing material and decryption keys out of screenshots, logs and tickets. Use invented examples even when a redaction feature is being demonstrated. A redacted preview can still contain identifying context.

[Metadata reference](METADATA_EXPOSURE.md) · [Threat model](THREAT_MODEL.md)
