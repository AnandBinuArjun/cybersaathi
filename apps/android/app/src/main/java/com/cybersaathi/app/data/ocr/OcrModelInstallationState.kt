package com.cybersaathi.app.data.ocr

enum class OcrModelInstallationState {
    NOT_INSTALLED,
    DOWNLOADING,
    VERIFYING,
    VALIDATING_ENGINE,
    READY,
    FAILED,
    CORRUPTED
}
