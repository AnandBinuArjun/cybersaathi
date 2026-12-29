# Android permissions and entry points

[CyberSaathi](../README.md) / [Documentation](README.md) / Understand the system

Read the [source manifest](../apps/android/app/src/main/AndroidManifest.xml) alongside the merged release manifest. Dependencies may add entries during the build.

| Declared permission | Feature | Check on a device |
| --- | --- | --- |
| `CAMERA` | Live QR scanner | Deny access and return to manual input. Camera hardware is optional. |
| `USE_BIOMETRIC` | Device authentication for the local vault | Cancel the prompt and confirm history remains locked. |
| `INTERNET` | Network operations such as downloading the optional Malayalam model | Try an interrupted download and confirm the prior model still works. |
| `POST_NOTIFICATIONS` | Optional practice reminders | Deny notifications and verify local checks still work. |

## Incoming and outgoing content

- The launcher accepts a single `text/plain` or `image/*` share. The review screen lets the user edit or cancel it.
- The file provider is private and supports temporary URI grants for exports.
- The Quick Settings tile uses the system tile binding permission. A widget and launcher shortcuts provide additional entry points.
- The manifest disables app backup. Treat uninstall and clearing app storage as potential loss of local history.

The source manifest requests no SMS, call log, contacts, background location or broad package-list access. It queries text-to-speech services. Recheck every release variant before making a store disclosure.

[Manual device plan](ANDROID_DEVICE_TEST_PLAN.md) · [Share handling](SMART_SHARE.md)
