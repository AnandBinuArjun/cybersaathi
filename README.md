<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/header-dark.webp">
  <source media="(prefers-color-scheme: light)" srcset="docs/images/header-light.webp">
  <img src="docs/images/header-light.webp" width="100%" alt="CyberSaathi — Check the scam. Keep your privacy. Web, Android and browser extension.">
</picture>

# CyberSaathi

[Open the free web beta](https://cybersaathi.abarjun.online) · [Emergency help](https://cybersaathi.abarjun.online/emergency) · [Public checks](https://github.com/AnandBinuArjun/cybersaathi/actions/workflows/public-status.yml) · [Report a security concern](SECURITY.md)

CyberSaathi is an open-source scam checker for messages, links, QR codes and screenshots. It explains warning signs in English and Malayalam and helps you decide what to do next. **You can check a message on your device without creating an account.**

[![License: MIT](https://img.shields.io/badge/license-MIT-087F73)](LICENSE)
[![Web checks](https://github.com/AnandBinuArjun/cybersaathi/actions/workflows/frontend-ci.yml/badge.svg?branch=main)](https://github.com/AnandBinuArjun/cybersaathi/actions/workflows/frontend-ci.yml)
[![Android checks](https://github.com/AnandBinuArjun/cybersaathi/actions/workflows/android-ci.yml/badge.svg?branch=main)](https://github.com/AnandBinuArjun/cybersaathi/actions/workflows/android-ci.yml)
[![API tests](https://github.com/AnandBinuArjun/cybersaathi/actions/workflows/backend-ci.yml/badge.svg?branch=main)](https://github.com/AnandBinuArjun/cybersaathi/actions/workflows/backend-ci.yml)
[![Browser tests](https://github.com/AnandBinuArjun/cybersaathi/actions/workflows/e2e.yml/badge.svg?branch=main)](https://github.com/AnandBinuArjun/cybersaathi/actions/workflows/e2e.yml)

**[User guide](docs/USER_GUIDE.md) · [Screenshots](docs/SCREENSHOTS.md) · [Run locally](#run-locally) · [Documentation](docs/README.md) · [Contribute](CONTRIBUTING.md)**

> **Release candidate** · Android `0.5.0-rc.2` is available for controlled testing. See [current capabilities](IMPLEMENTATION_STATUS.md) and [release requirements](docs/RELEASE_5.md).

## Try a check

Imagine you receive this message.

> URGENT! Share your OTP immediately or your account will be blocked.

Choose **Message**, paste the example and select **Check for Scam**. CyberSaathi highlights two clues — the request for a secret and the pressure to act immediately. Choose **Explain in Malayalam** to read the same assessment in Malayalam.

| English | മലയാളം |
| --- | --- |
| [![English warning with recommended actions, evidence and limitations](docs/screenshots/web-assessment.png)](docs/screenshots/web-assessment.png) | [![Malayalam explanation of the same fictional message](docs/screenshots/web-malayalam.png)](docs/screenshots/web-malayalam.png) |

Risk describes the warning signs. Confidence describes how much evidence supports that assessment. A low-risk result cannot verify a sender or payment address. [See how the rules work](docs/RISK_ENGINE.md).

## What you can do

### Review a suspicious request

- **Trace a conversation.** [Review several messages](docs/CONVERSATION_ANALYSIS.md) together to see where urgency or a demand for credentials appears.
- **Inspect a link or QR code.** Read the destination before deciding whether to open it. [Preview a UPI payment request](docs/PAYMENT_PROTECTION.md) without initiating a payment.
- **Check a screenshot.** Review the extracted text, correct recognition errors and [mask private details](docs/PRIVACY_CONTROLS.md) before sharing.

### Get help and keep evidence

- **Ask a trusted person.** [Encrypt the text you select](docs/EXCHANGE.md) and deliver the key through a separate confidential channel.
- **Keep an encrypted history.** Save selected assessments in the local vault. Web users can [export a backup or restore a previous vault](docs/VAULT_RECOVERY.md).
- **Respond to an incident.** If you already sent money or shared a code, open **I Need Help** and choose what happened.

| Review a payment request | Find incident guidance |
| --- | --- |
| [![Payment preview and safety questions](docs/screenshots/web-before-you-pay.png)](docs/screenshots/web-before-you-pay.png) | [![Emergency guide selection by incident type](docs/screenshots/web-emergency.png)](docs/screenshots/web-emergency.png) |

## Choose your platform

| Platform | Best for | Get started |
| --- | --- | --- |
| **Web and PWA** | Local checks, privacy tools, encrypted backups and manual transfers between browsers | [Run the web app](#run-locally) |
| **Android** | Sharing from another app, camera scanning and reviewing up to five screenshots | [Android setup](#android) |
| **Chromium extension** | Checking the current tab address on demand and reviewing pasted text | [Load the extension](apps/extension/README.md) |
| **FastAPI** | Integrating server-side analysis, guidance and optional account services | [API reference](docs/API_CONTRACTS.md) |

English and Malayalam are the main interface languages. Hindi, Kannada, Tamil and Telugu have selected quick checks. [Compare platform coverage](docs/FEATURE_PARITY.md).

<details>
<summary><strong>See Android, mobile web and the offline checker</strong></summary>

| Android emulator | Mobile web | Offline web |
| --- | --- | --- |
| ![Private Mode on Android](docs/screenshots/android.webp) | ![Mobile web checker](docs/screenshots/web-mobile.png) | ![Offline message and link checker](docs/screenshots/web-offline.png) |

After a successful online installation, the web fallback can check messages and links offline. See the [capture conditions](docs/SCREENSHOTS.md) and [small-screen findings](docs/ACCESSIBILITY_REPORT.md).

</details>

## Privacy and security

The default browser checker evaluates messages locally. Direct calls to the analysis API send their input to the service. A manual web transfer sends an encrypted copy and account-linked metadata. Android cloud sync is still pending.

<details>
<summary><strong>Where does a message go?</strong></summary>

```mermaid
flowchart TD
    A["Text you choose to check"] --> B["Local rules on web or Android"]
    B --> C["Warning signs, confidence and next steps"]
    C --> D{"What do you choose next?"}
    D -->|Clear| E["Dismiss the result"]
    D -->|Save| F["Encrypted local vault"]
    D -->|Share| G["Review selected text and encrypt it"]
    F -.->|Manual web transfer| H["Account-linked encrypted copy"]
```

A family message and a browser vault transfer each use a fresh key. Keep that key separate from the encrypted copy. Online app data deletion leaves the sign-in identity and local copies in place.

</details>

[Privacy modes](docs/PRIVACY_ARCHITECTURE.md) · [Data flows](docs/DATA_FLOW_INVENTORY.md) · [Threat model](docs/THREAT_MODEL.md) · [Security limitations](docs/SECURITY_LIMITATIONS.md)

## Run locally

Start with Node.js 22 and npm. The basic web checker works without provider credentials.

```sh
git clone https://github.com/AnandBinuArjun/cybersaathi.git
cd cybersaathi
npm --prefix apps/web ci
npm --prefix apps/web run dev
```

Open [localhost:3000](http://localhost:3000). On Windows, use `npm.cmd` if PowerShell blocks the npm shim. Start the following commands from the repository root in separate terminals.

### API

<details>
<summary>Start FastAPI with Python 3.12 on macOS, Linux or Windows</summary>

```sh
cd services/api
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn app.main:app --reload --port 8000
```

**Windows PowerShell**

```powershell
cd services/api
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Check [API health](http://localhost:8000/api/v1/health) and the [interactive contract](http://localhost:8000/docs). Local development uses SQLite. See the [deployment guide](docs/RELEASE_5.md) for PostgreSQL, Supabase and public build variables.

</details>

### Android

<details>
<summary>Build a debug APK with Android Studio or Gradle</summary>

Open `apps/android` in Android Studio. Use JDK 17, Gradle 8.13, Android Gradle Plugin 8.11.1 and SDK 36. The minimum API is 26. This checkout includes [wrapper properties](apps/android/gradle/wrapper/gradle-wrapper.properties) without launcher scripts. The command below uses Gradle on your path.

```sh
gradle -p apps/android lintDebug testDebugUnitTest assembleDebug
```

Use the debug APK under `apps/android/app/build/outputs/apk/debug/` on a disposable test profile. For beta packages, review the [Android workflow](https://github.com/AnandBinuArjun/cybersaathi/actions/workflows/android-ci.yml).

</details>

## Verify a change

<details>
<summary>Run the backend, web and extension checks</summary>

Run the following from the repository root after setup.

```sh
(cd services/api && .venv/bin/python -m pytest tests)
npm --prefix apps/web run typecheck
npm --prefix apps/web test
npm --prefix apps/web run build
npm --prefix apps/extension test
```

**PowerShell verification**

```powershell
Push-Location services/api
try {
    .\.venv\Scripts\python.exe -m pytest tests
} finally {
    Pop-Location
}
npm.cmd --prefix apps/web run typecheck
npm.cmd --prefix apps/web test
npm.cmd --prefix apps/web run build
npm.cmd --prefix apps/extension test
gradle -p apps/android lintDebug testDebugUnitTest assembleDebug
```

</details>

[Browser test setup](docs/TESTING.md) · [Device testing](docs/ANDROID_DEVICE_TEST_PLAN.md) · [Detection evaluation](docs/DETECTION_EVALUATION.md)

## Documentation and deployment

Start with the [documentation hub](docs/README.md) for user guides, architecture diagrams and release evidence. The [deployment checklist](docs/RELEASE_5.md) covers PostgreSQL migrations, Supabase, web build settings and Android signing. The Compose configuration is intended for local development.

[Architecture](docs/ARCHITECTURE.md) · [Known issues](KNOWN_ISSUES.md) · [Roadmap](ROADMAP.md) · [Changelog](CHANGELOG.md)

## Contributing

Help improve a translation, add a fictional scam example alongside a legitimate comparison, or test an accessibility fix. Read the [contribution guide](CONTRIBUTING.md) and [open tasks](TASKS.md) before starting.

Use [GitHub Issues](https://github.com/AnandBinuArjun/cybersaathi/issues) for reproducible, non-sensitive bugs. Leave real messages, personal details, keys and private security reports out of public issues.

## License

CyberSaathi is available under the [MIT License](LICENSE). Copyright © 2026 [Anand Binu Arjun](https://github.com/AnandBinuArjun).

Third-party dependencies and optional models retain their own licenses. See the [Malayalam OCR model details](docs/MALAYALAM_OCR_VERIFICATION.md).
