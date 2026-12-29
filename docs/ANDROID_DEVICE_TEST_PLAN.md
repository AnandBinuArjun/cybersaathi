# Android hardware test plan

[CyberSaathi](../README.md) / [Documentation](README.md) / Test and release

Physical-device tests below require execution on real hardware and must not be marked `VERIFIED` based solely on emulator or compilation runs.

## Suggested hardware coverage

- Current Android 16 / API 36 target device, including a 16 KiB page-size configuration where available
- Samsung Galaxy (One UI, Android 13–15)
- Google Pixel (Stock Android 14–15)
- OnePlus (OxygenOS, Android 13–15)
- Xiaomi / Redmi (HyperOS / MIUI, Android 13–14)
- Low-memory Android device (3–4 GB RAM, Android 8.0+ / API 26+)

## Manual Acceptance Checklist
1. **Installation & Launch:** Install `app-debug.apk`; verify Kingfisher adaptive launcher icon and cold start.
2. **Android Sharesheet:** Share a WhatsApp text message, a URL, and a screenshot to CyberSaathi; verify `ShareReviewScreen` opens once and does not repeat after rotation or process recreation.
3. **Photo Picker & Screenshot OCR:** Pick a PNG/JPEG screenshot, rotate 90°, enable contrast enhancement, extract text locally, edit text, and run local scam check.
4. **Camera QR & Gallery QR:** Grant `CAMERA`, scan a UPI QR and a website URL QR, test torch toggle, deny `CAMERA` permission and confirm graceful recovery.
5. **Screenshot Privacy Check:** Auto-detect OTP/phone/email/UPI coordinates, toggle regions, export sanitised PNG without original layers, and share via Android Sharesheet.
6. **Biometric & Device Credential Vault:** Save an encrypted assessment, background the app, reopen, confirm vault is locked, unlock with fingerprint/face/PIN, verify decryption and deletion.
7. **Simple Mode & TalkBack:** Enable Saathi Simple Mode, test large text scaling, Malayalam wrapping, and local TTS read-aloud.
8. **Offline Operation:** Enable Airplane Mode and verify message, URL/QR, privacy redaction, assistant, and emergency guides work without network.

## Record each run

| Build and signing variant | OS and device | Language and font scale | Scenario | Result and evidence |
| --- | --- | --- | --- | --- |
| Record commit and version | Record model and API | Record locale and scale | Use checklist number | Pass, fail or blocked with a sanitised reference |

Include failed model installation, notification denial, process death and upgrades from each legacy vault schema on disposable profiles. Repeat essential checks with the signed candidate. Emulator screenshots alone cannot close this checklist.

[Permissions](ANDROID_PERMISSIONS.md) · [Vault migration](VAULT_MIGRATION_VERIFICATION.md) · [OCR verification](MALAYALAM_OCR_VERIFICATION.md)
