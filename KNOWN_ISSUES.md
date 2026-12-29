# Known limitations and troubleshooting

[CyberSaathi](README.md) / [Documentation](docs/README.md) / Project records

| Symptom | What to check |
| --- | --- |
| Android welcome text is dim or the emergency action is partly covered | See the [320 × 640 emulator findings](docs/ACCESSIBILITY_REPORT.md). Hardware confirmation is pending. |
| A local result shows few warning signs | The engine cannot verify the sender. Review [detection limits](docs/DETECTION_EVALUATION.md). |
| The offline screen has fewer controls | Visit the site online once for service worker installation. Only the fallback checker is available on supported offline routes. |
| Export or deletion fails in Private mode | The current web client uses the cloud sync permission for authenticated requests. Confirm the mode and sign-in state before choosing whether to proceed. |
| The sign-in account survives deletion | The operation covers application data. It leaves provider identity, audit records and local copies separate. |
| A vault upgrade stalls | Close older browser tabs and retry. Keep a backup before upgrading. Avoid clearing browser storage. |
| A restore preview becomes stale | Another write changed the vault. Verify the backup again before confirming. |
| An Android upgrade lost a resolved flag | See the [v3 migration limitation](docs/VAULT_MIGRATION_VERIFICATION.md). |
| A beta APK fails to update | CI development signing keys can change. Use a disposable profile. Uninstalling can destroy local evidence. |
| A provider reports unavailable | Check server configuration and user consent. Structural checks cannot supply live reputation. |
| Windows blocks npm scripts | Use `npm.cmd` and `npx.cmd` from PowerShell. |

## Reporting a problem

Include the client, version, language, OS, expected behaviour and a synthetic reproduction. Remove account identifiers, private links, recovery material and real messages. Use a private channel for sensitive reports.

[Release evidence](IMPLEMENTATION_STATUS.md) · [Privacy boundaries](docs/SECURITY_LIMITATIONS.md)
