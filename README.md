<p align="center">
  <img src="apps/web/public/brand/apple-touch-icon.png" width="88" alt="CyberSaathi kingfisher">
</p>

# CyberSaathi

**Check a suspicious request before you click, pay or reply.**

CyberSaathi helps people spot warning signs in messages, links, QR codes and screenshots. It explains what triggered the warning and what to do next. The default message check runs on your device without an account.

**മലയാളം** · സംശയകരമായ സന്ദേശം പരിശോധിക്കാം. സ്വകാര്യത കാത്തുസൂക്ഷിക്കാം.

[![Web checks](https://github.com/AnandBinuArjun/cybersaathi/actions/workflows/frontend-ci.yml/badge.svg?branch=main)](https://github.com/AnandBinuArjun/cybersaathi/actions/workflows/frontend-ci.yml)
[![Android checks](https://github.com/AnandBinuArjun/cybersaathi/actions/workflows/android-ci.yml/badge.svg?branch=main)](https://github.com/AnandBinuArjun/cybersaathi/actions/workflows/android-ci.yml)
[![API tests](https://github.com/AnandBinuArjun/cybersaathi/actions/workflows/backend-ci.yml/badge.svg?branch=main)](https://github.com/AnandBinuArjun/cybersaathi/actions/workflows/backend-ci.yml)
[![Browser tests](https://github.com/AnandBinuArjun/cybersaathi/actions/workflows/e2e.yml/badge.svg?branch=main)](https://github.com/AnandBinuArjun/cybersaathi/actions/workflows/e2e.yml)

[Try a check](#try-a-check) · [Run locally](#run-locally) · [Screenshots](docs/SCREENSHOTS.md) · [Documentation](docs/README.md) · [Release status](IMPLEMENTATION_STATUS.md)

![CyberSaathi desktop checker with message, website, screenshot and QR code options](docs/screenshots/web-home.png)

> **Release candidate** · Android 0.5.0-rc.2 is intended for controlled testing. The [release guide](docs/RELEASE_5.md) explains what remains before public distribution.

## Try a check

1. Open the web app and choose **Message**. Use this fictional example.

   > URGENT! Share your OTP immediately or your account will be blocked.

2. Choose **Check for Scam**. Read the reasons and recommended actions. The request for a secret and the threat of losing access are separate clues.
3. Choose **Explain in Malayalam** to review the result in Malayalam. Use **Delete result** when finished.

| English assessment | Malayalam explanation |
| --- | --- |
| [![Critical warning with actions and evidence in English](docs/screenshots/web-assessment.png)](docs/screenshots/web-assessment.png) | [![Malayalam explanation for the same synthetic message](docs/screenshots/web-malayalam.png)](docs/screenshots/web-malayalam.png) |

**Low observed risk cannot establish trust.** CyberSaathi cannot confirm who sent a message or owns a payment address. If you already acted, open **I Need Help** and select what happened.

## Choose a client

| Client | Good for | Start here |
| --- | --- | --- |
| [Web and PWA](apps/web) | Message checks, screenshot review, encrypted history and manual transfers between browsers | [User walkthrough](docs/USER_GUIDE.md) |
| [Android](apps/android) | Share a message into the app, scan a QR code or review several screenshots | [Android guide](docs/ANDROID_ARCHITECTURE.md) |
| [Chromium extension](apps/extension/README.md) | Inspect an active tab address on request or review pasted text | [Load unpacked](apps/extension/README.md) |
| [FastAPI](services/api) | Integrate with the optional service or test server-side analysis | [API reference](docs/API_CONTRACTS.md) |

English and Malayalam are the main interface languages. Hindi, Kannada, Tamil and Telugu have limited quick checks. [Compare features by platform](docs/FEATURE_PARITY.md).

## Android and offline web

| Android · Private Mode | Mobile web · Offline checker |
| --- | --- |
| <img src="docs/screenshots/android.webp" width="285" alt="Android home on an API 36 emulator"> | <img src="docs/screenshots/web-offline.png" width="262" alt="Mobile browser after reloading offline"> |

[Full gallery and capture conditions](docs/SCREENSHOTS.md) · [Small-screen findings](docs/ACCESSIBILITY_REPORT.md)

## Where does a message go?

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

A family message and a web vault transfer use separate keys. Keep each key away from its encrypted message. Online services can see operational metadata. Direct analysis API calls send their input to the service. [Read the privacy guide](docs/PRIVACY_ARCHITECTURE.md) before enabling online features.

## Run locally

Use Node.js 22, npm and Python 3.12. Start each block from the repository root. Keep the API and web app running in separate terminals.

```sh
git clone https://github.com/AnandBinuArjun/cybersaathi.git
cd cybersaathi
```

### Web

```sh
npm --prefix apps/web ci
npm --prefix apps/web run dev
```

Open [localhost:3000](http://localhost:3000). On Windows, use `npm.cmd` if PowerShell blocks the npm shim. The basic checker works without provider credentials.

### API

```sh
cd services/api
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn app.main:app --reload --port 8000
```

<details>
<summary>Windows PowerShell setup</summary>

```powershell
cd services/api
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

</details>

Check [API health](http://localhost:8000/api/v1/health) and the [interactive contract](http://localhost:8000/docs). Local development uses SQLite. See the [deployment guide](docs/RELEASE_5.md) for PostgreSQL, Supabase and public build variables.

### Android

Open `apps/android` in Android Studio. Use JDK 17, Gradle 8.13, Android Gradle Plugin 8.11.1 and SDK 36. The minimum API is 26. This checkout includes [wrapper properties](apps/android/gradle/wrapper/gradle-wrapper.properties) without launcher scripts. The command below uses Gradle on your path.

```sh
gradle -p apps/android lintDebug testDebugUnitTest assembleDebug
```

Use the debug APK under `apps/android/app/build/outputs/apk/debug/` on a disposable test profile. For beta packages, review the [Android workflow](https://github.com/AnandBinuArjun/cybersaathi/actions/workflows/android-ci.yml).

## Verify a change

Run the following from the repository root after setup.

```sh
(cd services/api && .venv/bin/python -m pytest tests)
npm --prefix apps/web run typecheck
npm --prefix apps/web test
npm --prefix apps/web run build
npm --prefix apps/extension test
```

<details>
<summary>PowerShell verification</summary>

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

[Browser test setup](docs/TESTING.md) · [Contributing](CONTRIBUTING.md) · [Architecture](docs/ARCHITECTURE.md) · [Limitations](KNOWN_ISSUES.md) · [Changelog](CHANGELOG.md)
