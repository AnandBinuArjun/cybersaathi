package com.cybersaathi.app.data.ocr

import com.googlecode.tesseract.android.TessBaseAPI
import java.io.File

/**
 * Verifies downloaded OCR model files against pinned SHA-256 and TessBaseAPI loadability
 * before promoting them into active storage.
 */
object OcrModelVerifier {

    fun verifyChecksumAndSize(file: File, spec: PinnedOcrModelSpec): Result<String> {
        if (!file.exists()) {
            return Result.failure(IllegalStateException("Model file does not exist."))
        }
        if (file.length() != spec.expectedBytes) {
            return Result.failure(
                IllegalStateException("Unexpected model size: ${file.length()} bytes (expected ${spec.expectedBytes}).")
            )
        }
        val actualHash = OcrModelIntegrityVerifier.sha256Hex(file)
        if (!actualHash.equals(spec.expectedSha256, ignoreCase = true)) {
            return Result.failure(
                IllegalStateException("Checksum mismatch for ${spec.languageCode} OCR model.")
            )
        }
        return Result.success(actualHash)
    }

    fun verifyEngineCanLoad(stagingParentDir: File, langCode: String): Result<Unit> {
        val tess = TessBaseAPI()
        return try {
            val ok = tess.init(stagingParentDir.absolutePath, langCode)
            if (ok) Result.success(Unit)
            else Result.failure(IllegalStateException("Tesseract failed to initialise staged $langCode model."))
        } catch (t: Throwable) {
            Result.failure(t)
        } finally {
            runCatching { tess.recycle() }
        }
    }
}
