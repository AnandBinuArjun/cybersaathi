package com.cybersaathi.app.data.ocr

import android.content.Context
import java.io.File
import java.security.MessageDigest

data class OcrModelStatus(
    val languageCode: String,
    val displayName: String,
    val version: String,
    val approxSizeMb: Float,
    val isInstalled: Boolean,
    val sha256: String? = null
)

object OcrModelIntegrityVerifier {
    fun sha256Hex(file: File): String {
        val digest = MessageDigest.getInstance("SHA-256")
        file.inputStream().use { input ->
            val buf = ByteArray(8192)
            while (true) {
                val read = input.read(buf)
                if (read <= 0) break
                digest.update(buf, 0, read)
            }
        }
        return digest.digest().joinToString("") { "%02x".format(it) }
    }
}

/**
 * Manages optional local OCR language models (e.g., Malayalam tessdata_fast) stored in app-private storage.
 * Never downloads models silently in Private Mode.
 */
class OcrModelManager(private val context: Context) {
    private val tessdataDir = File(context.filesDir, "tessdata").apply { mkdirs() }
    private val malModelFile = File(tessdataDir, "mal.traineddata")

    fun getMalayalamModelStatus(): OcrModelStatus {
        val installed = malModelFile.exists() && malModelFile.length() > 100_000L
        return OcrModelStatus(
            languageCode = "ml",
            displayName = "Malayalam (tessdata_fast)",
            version = "4.1.0",
            approxSizeMb = 4.2f,
            isInstalled = installed,
            sha256 = if (installed) OcrModelIntegrityVerifier.sha256Hex(malModelFile) else null
        )
    }

    fun deleteMalayalamModel(): Boolean {
        return if (malModelFile.exists()) malModelFile.delete() else true
    }
}
