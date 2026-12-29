# How to verify a change

[CyberSaathi](../README.md) / [Documentation](README.md) / Test and release

Run [setup](../README.md#run-locally) first. Use fictional messages and disposable browser profiles. Record the commit, environment, command and result. Never attach real incident evidence or credentials.

## Local checks

| Scope | From the repository root |
| --- | --- |
| Backend | `(cd services/api && .venv/bin/python -m pytest tests)` |
| Web types | `npm --prefix apps/web run typecheck` |
| Web unit tests | `npm --prefix apps/web test` |
| Production web build | `npm --prefix apps/web run build` |
| Extension | `npm --prefix apps/extension test` |
| Android | `gradle -p apps/android lintDebug testDebugUnitTest assembleDebug` |
| Connected Android | `gradle -p apps/android connectedDebugAndroidTest` with a connected emulator or test phone |

## Browser journeys

Start the API at `127.0.0.1:8000`. Build the web app and extension first. In a second terminal, start the production web server.

```sh
npm --prefix apps/web run start -- -H 127.0.0.1 -p 3000
```

In another terminal, use the installed Playwright version.

```sh
cd apps/web
npx playwright install chromium
npm run test:e2e
```

The [browser suite](../apps/web/e2e) includes the message flow, family exchange, extension popup, offline navigation and interrupted vault replacement. On Linux, [the CI workflow](../.github/workflows/e2e.yml) also installs Chromium system dependencies.

## Read the workflows

```mermaid
flowchart TD
    C["Candidate commit"] --> W["Web, extension and browser journeys"]
    C --> A["API tests and migration checks"]
    C --> M["Android build and emulators when paths match"]
    C --> D["Docker images and temporary PostgreSQL"]
    W --> R["Review reports and remaining gaps"]
    A --> R
    M --> R
    D --> R
    R --> H["Separate hardware and staging trials"]
```

- [Frontend CI](../.github/workflows/frontend-ci.yml) publishes synthetic detection reports. The [evaluation guide](DETECTION_EVALUATION.md) explains what they measure.
- [Backend CI](../.github/workflows/backend-ci.yml) runs migrations in both directions and discovers the test directory. Use a disposable database for downgrade tests.
- [Container smoke test](../.github/workflows/container-smoke.yml) starts the images with synthetic configuration. It cannot verify a live Supabase project.
- [Security checks](../.github/workflows/security.yml) allow the npm audit step to continue after a nonzero exit. Inspect the audit output directly.
- [Android CI](../.github/workflows/android-ci.yml) builds development APKs and an unsigned bundle. [Instrumentation](../.github/workflows/android-instrumentation.yml) targets APIs 33 and 36. A documentation-only commit may skip these jobs.

[Device trials](ANDROID_DEVICE_TEST_PLAN.md) · [Consumer study](CONSUMER_TESTS.md) · [Release decision](RELEASE_5.md)
