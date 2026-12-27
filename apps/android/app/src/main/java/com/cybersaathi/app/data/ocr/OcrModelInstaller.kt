package com.cybersaathi.app.data.ocr

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOn
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL

sealed class OcrDownloadState {
    data object Idle : OcrDownloadState()
    data class Downloading(val progressPercent: Int, val downloadedBytes: Long, val totalBytes: Long) : OcrDownloadState()
    data class Completed(val sha256: String) : OcrDownloadState()
    data class Failed(val reason: String) : OcrDownloadState()
}

/**
 * Downloads and verifies the official tesseract-ocr/tessdata_fast Malayalam model (~4.2 MB)
 * ONLY after explicit user consent. Uses staged .part download and atomic rename.
 */
class OcrModelInstaller(private val context: Context) {
    companion object {
        const val MAL_MODEL_URL =
            "https://github.com/tesseract-ocr/tessdata_fast/raw/main/mal.traineddata"
        const val MIN_VALID_BYTES = 500_000L
    }

    private val tessdataDir = File(context.filesDir, "tessdata").apply { mkdirs() }
    private val targetFile = File(tessdataDir, "mal.traineddata")
    private val stagingFile = File(tessdataDir, "mal.traineddata.part")

    fun downloadMalayalamModel(): Flow<OcrDownloadState> = flow {
        emit(OcrDownloadState.Downloading(0, 0L, 0L))
        var conn: HttpURLConnection? = null
        try {
            val url = URL(MAL_MODEL_URL)
            conn = (url.openConnection() as HttpURLConnection).apply {
                connectTimeout = 15_000
                readTimeout = 30_000
                instanceFollowRedirects = true
            }
            val code = conn.responseCode
            if (code !in 200..299) {
                emit(OcrDownloadState.Failed("HTTP $code while fetching Malayalam OCR model."))
                return@flow
            }
            val total = conn.contentLengthLong
            var downloaded = 0L
            conn.inputStream.use { input ->
                FileOutputStream(stagingFile).use { output ->
                    val buf = ByteArray(16_384)
                    while (true) {
                        val read = input.read(buf)
                        if (read <= 0) break
                        output.write(buf, 0, read)
                        downloaded += read
                        val pct = if (total > 0) ((downloaded * 100L) / total).toInt().coerceIn(0, 99) else 50
                        emit(OcrDownloadState.Downloading(pct, downloaded, total))
                    }
                }
            }
            if (!stagingFile.exists() || stagingFile.length() < MIN_VALID_BYTES) {
                stagingFile.delete()
                emit(OcrDownloadState.Failed("Downloaded model file was incomplete or invalid."))
                return@flow
            }
            if (targetFile.exists()) targetFile.delete()
            if (!stagingFile.renameTo(targetFile)) {
                stagingFile.copyTo(targetFile, overwrite = true)
                stagingFile.delete()
            }
            val hash = OcrModelIntegrityVerifier.sha256Hex(targetFile)
            emit(OcrDownloadState.Completed(hash))
        } catch (e: Exception) {
            stagingFile.delete()
            emit(OcrDownloadState.Failed(e.message ?: "Failed to download Malayalam OCR model."))
        } finally {
            conn?.disconnect()
        }
    }.flowOn(Dispatchers.IO)
}
