# Threat model and review checklist

[CyberSaathi](../README.md) / [Documentation](README.md) / Review privacy and security

The protected assets include private messages, screenshots, payment requests, saved evidence, account sessions, transfer keys and the integrity of advice. Review each boundary when a feature begins moving new data.

```mermaid
flowchart TD
    A["Untrusted message, file or QR code"] --> B["Local review and validation"]
    B --> C["Device storage"]
    B -->|User chooses to share| D["Recipient and delivery channels"]
    B -->|Online operation| E["API and account services"]
    E --> F["Database and backups"]
    E -.->|Optional lookup| G["External provider"]
```

| Concern | Control to review | Evidence to collect |
| --- | --- | --- |
| Accidental action on a QR code or link | Treat decoded values as data and require deliberate action | Fictional payload stays in preview |
| Exposure of private text | Local defaults, review before sharing, minimal logs | Check browser requests and generated reports for synthetic markers |
| Temporary result disclosure | Separate assessment token in a request header | Missing, expired and deleted result tests |
| Cross-account data access | Verify session identity and scope database queries to the owner | Two disposable accounts retain separate exports |
| Record loss during restore | Verify first, then commit metadata and records together | Browser abort, stale preview and rollback tests |
| Lost device or shared screen | Lock controls and local encryption | Background, cancellation and timeout trials |
| Misleading advice | Evidence labels, limitations and human review | Compare legitimate and suspicious examples by language |
| Outdated or incorrect public content | Source review and translation checks | Verify destinations and date each review |

## Release review

Confirm assistant session isolation, provider retention, operational logging, secret management and backup expiry against the actual deployment. Review older clients and migration paths before distributing a rollback. Record remaining risks and an owner for each release decision.

[Privacy controls](PRIVACY_CONTROLS.md) · [Security limitations](SECURITY_LIMITATIONS.md) · [Release checklist](RELEASE_5.md)
