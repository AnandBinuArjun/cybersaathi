# CyberSaathi screen gallery

[CyberSaathi](../README.md) / [Documentation](README.md) / Use the product

These captures use the application at [3252dd0](https://github.com/AnandBinuArjun/cybersaathi/commit/3252dd0c2d30524aab19d23965eef16a690f98dc) with fictional input and no personal account. Open an image to inspect it at full resolution.

## Native Android

| Choose a language and continue without an account | Private Mode home |
| --- | --- |
| ![Android welcome screen with English and Malayalam options](screenshots/onboarding.webp) | ![Android home with checking, safety and vault actions](screenshots/android.webp) |

These are debug-build captures from an Android 16 emulator at 320 × 640. The welcome text has low contrast and the lower navigation overlaps the emergency action at this size. See [accessibility findings](ACCESSIBILITY_REPORT.md) before using these screens in public material.

## Browser

![Web home at 1340 by 916 with the Message tab selected](screenshots/web-home.png)

| Mobile web · 412 × 896 | Offline fallback · 412 × 896 |
| --- | --- |
| ![Mobile browser layout showing the checker input](screenshots/web-mobile.png) | ![Offline message and link checker after a disconnected reload](screenshots/web-offline.png) |

The offline capture follows service worker installation and a browser reload with network access disabled. [Offline test](../apps/web/e2e/offline.spec.ts)

## One check in two languages

| English | Malayalam |
| --- | --- |
| ![An English warning about a fictional request for a secret](screenshots/web-assessment.png) | ![The same explanation after switching to Malayalam](screenshots/web-malayalam.png) |

Both captures show the result card for the same fictional input. The [first-check guide](USER_GUIDE.md) gives the exact example.

## Privacy and evidence

| Review sensitive details | Select a processing mode |
| --- | --- |
| ![Privacy Check with redaction choices](screenshots/web-privacy-check.png) | ![Web privacy settings and local vault status](screenshots/web-settings-privacy.png) |

![Empty Saved Assessments screen showing import and recovery controls](screenshots/web-history.png)

## Payments and incident guidance

| Check a request | Choose an incident |
| --- | --- |
| ![Before you pay form and safety questions](screenshots/web-before-you-pay.png) | ![Emergency options for several incident types](screenshots/web-emergency.png) |

## Browser extension

<img src="screenshots/extension.png" width="355" alt="CyberSaathi popup flagging urgency and a request for credentials">

The generated popup was opened locally in Chromium to exercise message checking. This capture does not demonstrate an active-tab permission grant. Follow the [extension guide](../apps/extension/README.md) to test that action.

## Refreshing the gallery

Build from a clean checkout, use a fresh profile, choose fictional content and inspect every image for sensitive information. Match the viewport and file names above. For Android, capture first launch before completing onboarding, then capture the home screen. Keep hardware results distinct from emulator evidence. Update the source revision and captions when the interface changes.
