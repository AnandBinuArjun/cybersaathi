# Malayalam OCR model verification

[CyberSaathi](../README.md) / [Documentation](README.md) / Test and release

## [Pinned model specification](../apps/android/app/src/main/java/com/cybersaathi/app/data/ocr/OcrModelManifest.kt)
- **Source:** `https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/4.1.0/mal.traineddata`
- **License:** Apache-2.0 (`tesseract-ocr/tessdata_fast`)
- **Version:** `4.1.0`
- **Exact Size:** `5,275,996` bytes
- **Verified SHA-256:** `bd05cbf1b197e7810d2903419aedb06f9ef77bfedf50b358673c1d18d707cdb4`

## Installation & Verification Flow
1. User explicitly consents to download (~5.03 MB).
2. `OcrModelInstaller` downloads to `cacheDir/ocr_staging/tessdata/mal.traineddata.part`.
3. `OcrModelVerifier.verifyChecksumAndSize` validates exact byte count (`5,275,996`) and SHA-256.
4. `OcrModelVerifier.verifyEngineCanLoad` runs `TessBaseAPI.init(...)` on the staged directory before promoting to `filesDir/tessdata/mal.traineddata`.
5. Any existing working model is preserved if download, checksum, or engine verification fails.

## Failure cases for a disposable test profile

| Exercise | Expected behaviour |
| --- | --- |
| Cancel the download | No partial model becomes active |
| Present an incomplete staging file | Size or checksum validation prevents activation |
| Reopen the app offline after successful installation | The installed language can be used without another download |
| Remove the model from the privacy dashboard | The user must install it again for Malayalam recognition |

Use a fictional mixed-language screenshot. Compare names, amounts and line order manually. A matching checksum confirms the file identity, not recognition accuracy.

[Installer](../apps/android/app/src/main/java/com/cybersaathi/app/data/ocr/OcrModelInstaller.kt) · [Verifier](../apps/android/app/src/main/java/com/cybersaathi/app/data/ocr/OcrModelVerifier.kt)
