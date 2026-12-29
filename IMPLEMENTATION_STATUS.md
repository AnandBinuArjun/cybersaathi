# What ships in RC2

[CyberSaathi](README.md) / [Documentation](docs/README.md) / Project records

The Android build identifies this candidate as **0.5.0-rc.2** (version code 5). The web, extension and API have their own package versions. A candidate build does not establish public availability.

| User goal | Available today | Boundary |
| --- | --- | --- |
| Review a message | Web, Android and extension phrase checks | Rule coverage varies by client and language |
| Review a link or QR code | Local structure checks in web and Android | A displayed payee or hostname can still mislead |
| Review screenshots | OCR and editable text, with up to five images in Android conversation review | Malayalam on Android requires the optional model |
| Keep a private history | Encrypted web and Android vaults | Independent formats and recovery paths |
| Ask someone for help | Encrypted text exchange | The user must deliver the key separately |
| Move a saved record | Manual transfer between signed-in web vaults | Android account sync remains unavailable |
| Use the app offline | Android tools and a limited web fallback after installation | Web fallback covers messages and links |
| Manage cloud data | Web export and confirmed application data removal | Sign-in identity and audit history remain |

## How to verify the candidate

| Evidence | What to inspect |
| --- | --- |
| [Actions](https://github.com/AnandBinuArjun/cybersaathi/actions) | Match the revision to each result. Android jobs run on selected paths. |
| [Feature matrix](docs/FEATURE_PARITY.md) | Compare supported actions before writing cross-platform copy. |
| [Device protocol](docs/ANDROID_DEVICE_TEST_PLAN.md) | Collect evidence for camera, biometrics, migration and accessibility. |
| [Detection evaluation](docs/DETECTION_EVALUATION.md) | Separate synthetic regression cases from an independent study. |

## Open release decisions

Public distribution depends on a configured identity provider, an account closure process, privacy review, signed builds, hardware trials and a release decision. See the [release checklist](docs/RELEASE_5.md) and [outstanding work](TASKS.md).
