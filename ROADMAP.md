# Product roadmap

[CyberSaathi](README.md) / [Documentation](docs/README.md) / Project records

The immediate goal is a controlled beta in which a first-time user can check a suspicious request, understand the warning and decide what to keep. The sequence below is a proposal. It carries no committed delivery dates.

```mermaid
flowchart TD
    A["RC2 candidate"] --> B["Account controls and recovery"]
    A --> C["Device and language trials"]
    B --> D["Staging rehearsal"]
    C --> D
    D --> E{"Release evidence complete?"}
    E -->|Yes| F["Closed beta"]
    E -->|No| G["Resolve findings and repeat affected tests"]
    G --> D
```

| Priority | Work | Evidence of completion |
| --- | --- | --- |
| 1 | Separate account closure from online data removal | Disposable accounts, session revocation and partial-failure tests |
| 2 | Qualify local storage and recovery | Upgrades on real devices, interrupted restore and documented recovery limits |
| 3 | Measure comprehension and detection | Independent cases, language review and observed user tasks |
| 4 | Rehearse release and support | Signed candidate, rollback exercise, contact channel and incident process |

## Later proposals

Explore user-initiated encrypted Android transfers before automatic sync. Assess device enrolment, conflict handling and recovery separately. Expand regional interfaces after native-speaker review. Administration, billing, document analysis and live feeds remain proposals.

[Current capability matrix](docs/FEATURE_PARITY.md) · [Release checklist](docs/RELEASE_5.md)
