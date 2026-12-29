# How CyberSaathi works

[CyberSaathi](../README.md) / [Documentation](README.md) / Understand the system

The browser, Android app and extension can review user-selected content locally. The API supports separate server-side checks and optional services. A working local checker does not require a running identity provider.

```mermaid
flowchart TD
    W["Next.js web app"] --> L["TypeScript rules"]
    W --> V["IndexedDB vault"]
    A["Android app"] --> K["Kotlin rules and OCR"]
    A --> D["SQLite and Android Keystore"]
    X["Extension popup"] --> P["Local phrase and address checks"]
    W -.->|Selected online actions| API["FastAPI"]
    API --> Auth["Supabase token verification"]
    API --> DB["PostgreSQL"]
    API --> S["Server rules and optional providers"]
```

## Follow one check

```mermaid
sequenceDiagram
    actor Person
    participant Client
    participant Rules
    participant Vault
    Person->>Client: Review a message
    Client->>Rules: Evaluate text locally
    Rules-->>Client: Findings and limitations
    Client-->>Person: Explain risk and confidence
    opt User chooses to save
        Person->>Client: Unlock and save
        Client->>Vault: Persist encrypted record
    end
```

## Code map

| Concern | Start here | What to trace |
| --- | --- | --- |
| Browser | [Routes](../apps/web/src/app) · [local engine](../apps/web/src/lib/localEngine) | Inputs, state changes and result rendering |
| Offline | [Service worker](../apps/web/public/sw.js) · [fallback](../apps/web/offline) | Public assets, navigation allowlist and cache updates |
| Android | [Application sources](../apps/android/app/src/main/java/com/cybersaathi/app) | Activity, Compose navigation, local data and settings |
| Extension | [Popup](../apps/extension/popup.js) · [worker](../apps/extension/worker.js) | Explicit tab inspection and local text checks |
| API | [Application](../services/api/app/main.py) · [routes](../services/api/app/api/v1) | Authentication, request validation and response policy |
| Persistence | [Models](../services/api/app/db) · [migrations](../services/api/alembic) | Account ownership, deletion and schema changes |
| Shared resources | [Localisation](../packages/localisation) · [design tokens](../packages/design-tokens) · [risk contract](../packages/risk-contracts) | Shared vocabulary and fixtures |

## Deployment boundaries

The web build embeds public service configuration. Keep credentials in the API environment. Development can use SQLite. Staging and production use PostgreSQL with explicit migrations. The temporary analysis store is process-local, so an API restart or a request routed to a different worker can lose access to a result.

[Architecture decisions](../DECISIONS.md) · [API reference](API_CONTRACTS.md) · [Data inventory](DATA_FLOW_INVENTORY.md)
